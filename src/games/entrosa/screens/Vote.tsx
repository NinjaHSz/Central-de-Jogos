import { useState } from 'react'
import Btn from '../../../design/Btn'
import type { Player } from '../game/engine'

type Props = {
  players: Player[]
  allowNull?: boolean
  allowKill?: boolean
  allowResenha?: boolean
  onKill?: (ids: number[]) => void
  onResenhaKill?: (id: number) => void
  onConfirm: (id: number | null) => void
}

type Choice = number | 'nulo' | null

function KnifeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M22.3126 4.96558C22.3114 4.50308 22.1734 4.05129 21.916 3.66707C21.6585 3.28285 21.2932 2.98338 20.8659 2.80638C20.4386 2.62937 19.9685 2.58273 19.5148 2.67234C19.061 2.76195 18.644 2.9838 18.316 3.30995L13.6089 8.0162L1.90698 19.7218C1.81237 19.8165 1.74481 19.9348 1.71134 20.0644C1.67786 20.194 1.67968 20.3302 1.7166 20.4589C1.75353 20.5875 1.82421 20.704 1.92132 20.7961C2.01843 20.8882 2.13843 20.9527 2.26886 20.9828C3.3817 21.2407 4.52027 21.3712 5.66261 21.3718C8.75167 21.3718 11.8417 20.4156 14.7507 18.5378C17.7282 16.6159 19.456 14.4296 19.532 14.3378C19.645 14.1935 19.7013 14.0129 19.6902 13.83C19.6792 13.6471 19.6015 13.4745 19.472 13.345L17.1854 11.0593L21.6273 6.61651C21.8446 6.40003 22.0171 6.14274 22.1347 5.85942C22.2523 5.5761 22.3127 5.27233 22.3126 4.96558ZM13.8967 17.3031C10.6689 19.375 7.3398 20.2018 3.98167 19.7687L13.8751 9.87245L17.9148 13.9131C16.7254 15.2098 15.3751 16.349 13.8967 17.3031Z"
        fill="currentColor"
      />
    </svg>
  )
}

function PistolIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <g clipPath="url(#clip0_712_5)">
        <path d="M13.2506 3.8683L13.0734 4.41236L8.53305 7.90249L3.99275 11.3926L3.77781 11.2119L3.56287 11.0313L3.34146 11.2147C3.13581 11.385 3.11962 11.4101 3.11374 11.5671C3.11026 11.6601 3.08995 12.0291 3.06857 12.3871L3.02971 13.0379L2.60672 13.3772C2.26643 13.6502 2.19068 13.7256 2.2193 13.7629C2.26648 13.8243 2.77852 14.1573 3.18689 14.3921C3.58946 14.6236 4.11003 15.0256 4.36911 15.305L4.56325 15.5144L4.51126 15.8721C4.48264 16.0688 4.4793 16.2228 4.50383 16.2143C4.52841 16.2058 4.71328 16.1914 4.91466 16.1823C5.38945 16.1607 5.93436 16.2374 6.17909 16.3602C6.4529 16.4976 6.60071 16.7468 6.9608 17.678C7.83565 19.9404 7.96677 20.2543 8.30262 20.8911C8.6935 21.6321 9.09937 22.2116 9.33434 22.3641C9.51946 22.4843 9.74851 22.5298 9.97791 22.4919C10.1661 22.4608 10.1778 22.4525 11.8298 21.1837L13.4923 19.9069L13.5454 19.7438C13.6127 19.5374 13.6044 19.2656 13.5235 19.029C13.4887 18.9276 13.3155 18.5599 13.1386 18.212C12.8361 17.6174 11.8353 15.5393 11.7794 15.39C11.756 15.3273 11.8675 15.2331 13.12 14.2569C14.4302 13.2357 14.4908 13.184 14.6024 12.992C14.8566 12.5545 14.9062 12.112 14.7563 11.6186C14.6681 11.3284 14.3702 10.6153 14.1161 10.0866L13.9254 9.68967L14.529 9.20022C15.0366 8.78854 15.1433 8.68718 15.1999 8.5625C15.3297 8.27632 15.4072 7.91548 15.3925 7.66522L15.3776 7.41259L17.0871 6.09829C18.7945 4.78567 18.7968 4.78374 18.8856 4.5992C18.9457 4.47451 18.9651 4.35307 18.9453 4.22577C18.9173 4.04657 18.8768 3.98344 18.1332 2.96053C17.7027 2.3684 17.3028 1.84759 17.2444 1.80317C17.0903 1.6857 16.8861 1.64589 16.6819 1.69339C16.5209 1.73089 16.4072 1.80844 15.5539 2.46276L14.6049 3.19048L14.4649 3.05213C14.3879 2.97609 14.2861 2.87962 14.2386 2.83783L14.1522 2.76186L13.7901 3.04303L13.4279 3.32423L13.2506 3.8683ZM5.77308 11.7142C5.77104 11.8872 5.83279 11.969 5.97983 11.9883C6.09401 12.0033 6.138 11.9703 11.6364 7.74666C14.6841 5.40544 17.1856 3.46677 17.1952 3.43849C17.2163 3.37639 17.1891 3.20135 17.1505 3.15119C17.1353 3.1313 17.0592 3.10671 16.9815 3.09652L16.8402 3.07795L11.3074 7.32729L5.77465 11.5766L5.77308 11.7142ZM10.2262 12.531C10.2332 12.54 10.4186 12.9331 10.6384 13.4045C10.8581 13.8759 11.0499 14.2772 11.0645 14.2963C11.083 14.3203 11.4256 14.0691 12.1819 13.477C13.6914 12.2956 13.6598 12.3662 13.1786 11.2472C13.0093 10.8534 12.8564 10.5294 12.8388 10.527C12.7989 10.5218 10.2089 12.5084 10.2262 12.531ZM7.44973 15.3537C7.34065 15.5622 7.33091 15.809 7.42248 16.045C7.46252 16.1481 7.91777 17.2011 8.43418 18.385C9.44222 20.6959 9.43601 20.6846 9.75444 20.7911C9.97892 20.8662 10.2069 20.8399 10.4213 20.7141C10.5238 20.6539 10.9257 20.3524 11.3144 20.0442C11.9058 19.5751 12.0308 19.4618 12.0803 19.3498C12.1561 19.1784 12.167 18.9298 12.1062 18.7604C12.08 18.6873 11.7164 17.982 11.2984 17.193C10.8803 16.404 10.39 15.4764 10.2087 15.1318C10.0275 14.7871 9.84058 14.4548 9.79339 14.3932C9.66271 14.2229 9.37834 14.1003 9.15136 14.1162C8.95272 14.1301 8.95103 14.1311 8.24339 14.6609C7.60841 15.1363 7.52561 15.2086 7.44973 15.3537Z" fillRule="evenodd" clipRule="evenodd" fill="currentColor"/>
      </g>
      <defs>
        <clipPath id="clip0_712_5">
          <rect width="24" height="24" fill="white"/>
        </clipPath>
      </defs>
    </svg>
  )
}

export default function Vote({ players, allowNull = false, allowKill = false, allowResenha = false, onKill, onResenhaKill, onConfirm }: Props) {
  const [selected, setSelected] = useState<Choice>(null)
  const [deathMode, setDeathMode] = useState(false)
  const [dead, setDead] = useState<Set<number>>(new Set())
  const [resenhaMode, setResenhaMode] = useState(false)
  const [resenhaTarget, setResenhaTarget] = useState<number | null>(null)
  const [shot, setShot] = useState(false)
  const isNull = selected === 'nulo'
  const selectedName = players.find((player) => player.id === selected)?.name ?? ''
  const resenhaTargetName = players.find((player) => player.id === resenhaTarget)?.name ?? ''

  const toggleDead = (id: number) => {
    setDead((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleKillButton = () => {
    if (!deathMode) {
      setDeathMode(true)
      setResenhaMode(false)
      setResenhaTarget(null)
      setSelected(null)
      return
    }
    if (dead.size > 0) onKill?.([...dead])
    setDeathMode(false)
    setDead(new Set())
  }

  const handleResenhaButton = () => {
    if (!resenhaMode) {
      setResenhaMode(true)
      setDeathMode(false)
      setDead(new Set())
      setSelected(null)
      return
    }
    if (resenhaTarget !== null) onResenhaKill?.(resenhaTarget)
    setResenhaMode(false)
    setResenhaTarget(null)
  }

  const isOdd = players.length % 2 === 1

  return (
    <section className="screen screen--vote">
      <header className="screen__head">
        <span className="eyebrow">Votação</span>
        <h1 className="title">Quem foi o mais votado?</h1>
        <p className="muted">
          {allowNull
            ? 'O celular registra o voto do grupo. Ninguém sai se o voto for nulo.'
            : 'Toquem no nome acusado pelo grupo. Uma pessoa só.'}
        </p>
      </header>

      <div className="vote__grid" role="group" aria-label="Jogadores">
        {players.map((player, index) => {
          const isLast = isOdd && index === players.length - 1
          const inDead = dead.has(player.id)
          const isTarget = resenhaTarget === player.id
          return (
            <button
              key={player.id}
              type="button"
              aria-pressed={deathMode ? inDead : resenhaMode ? isTarget : selected === player.id}
              className={`vote__card${!deathMode && !resenhaMode && selected === player.id ? ' is-active' : ''}${deathMode && inDead ? ' is-dead' : ''}${resenhaMode && isTarget ? ' is-target' : ''}`}
              style={{ gridColumn: isLast ? '1 / -1' : undefined }}
              onClick={() => {
                if (deathMode) toggleDead(player.id)
                else if (resenhaMode) setResenhaTarget(player.id)
                else setSelected(player.id)
              }}
            >
              {player.name}
            </button>
          )
        })}
        {allowNull ? (
          <>
            <button
              type="button"
              aria-pressed={isNull}
              className={`vote__card vote__null${isNull ? ' is-active' : ''}`}
              style={{ gridColumn: '1 / -1' }}
              onClick={() => {
                if (deathMode || resenhaMode) return
                setSelected('nulo')
              }}
            >
              NULO
            </button>
            {allowKill ? (
              <button
                type="button"
                aria-pressed={deathMode}
                aria-label="Mortes"
                className={`vote__killbtn${deathMode ? ' is-killing' : ''}`}
                style={{ gridColumn: allowResenha ? undefined : '1 / -1' }}
                onClick={handleKillButton}
              >
                <KnifeIcon />
              </button>
            ) : null}
            {allowResenha ? (
              <button
                type="button"
                aria-pressed={resenhaMode}
                aria-label="Resenha"
                className={`vote__resenhbtn${resenhaMode ? ' is-killing' : ''}`}
                style={{ gridColumn: allowKill ? undefined : '1 / -1' }}
                onClick={handleResenhaButton}
              >
                <PistolIcon />
              </button>
            ) : null}
          </>
        ) : null}
      </div>

      <div className="screen__foot">
        {resenhaMode ? (
          <div className="confirm">
            <p className="confirm__text">
              {resenhaTarget !== null ? `Matar ${resenhaTargetName}?` : 'Selecione quem o Resenha mata.'}
            </p>
            <div className="confirm__actions">
              <Btn variant="ghost" onClick={() => { setResenhaMode(false); setResenhaTarget(null) }}>
                Cancelar
              </Btn>
              <Btn
                disabled={resenhaTarget === null}
                onClick={() => {
                  if (resenhaTarget !== null) onResenhaKill?.(resenhaTarget)
                  setShot(true)
                  window.setTimeout(() => setShot(false), 700)
                  setResenhaMode(false)
                  setResenhaTarget(null)
                }}
              >
                Matar
              </Btn>
            </div>
          </div>
        ) : deathMode ? (
          <div className="confirm">
            <p className="confirm__text">
              {dead.size > 0 ? `Eliminar ${dead.size} jogador(es)?` : 'Selecione quem o Entrosa matou.'}
            </p>
            <div className="confirm__actions">
              <Btn variant="ghost" onClick={() => { setDeathMode(false); setDead(new Set()) }}>
                Cancelar
              </Btn>
              <Btn
                disabled={dead.size === 0}
                onClick={() => {
                  if (dead.size > 0) onKill?.([...dead])
                  setDeathMode(false)
                  setDead(new Set())
                }}
              >
                Eliminar
              </Btn>
            </div>
          </div>
        ) : selected === null ? (
          <Btn block disabled>
            Escolham alguém
          </Btn>
        ) : (
          <div className="confirm">
            <p className="confirm__text">
              {isNull ? 'Registrar voto nulo?' : `Tirar ${selectedName}?`}
            </p>
            <div className="confirm__actions">
              <Btn variant="ghost" onClick={() => setSelected(null)}>
                Cancelar
              </Btn>
              <Btn onClick={() => onConfirm(isNull ? null : selected)}>
                {isNull ? 'Confirmar nulo' : 'Tirar'}
              </Btn>
            </div>
          </div>
        )}
      </div>

      {shot ? <div className="vote__shot" aria-hidden="true" /> : null}
    </section>
  )
}