import './style.css'
import { gsap } from 'gsap'
import { advance, cell, newGame, rewards, tiles } from './game'
import astronaut from './astro.svg?raw'
import { makeDie } from './dice'
import star from './star.svg'
import gem from './gem.svg'
import heart from './heart.svg'
import chest from './chest.svg'
import start from './start.svg'

const get = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!
const track = get('.track')
const player = get('.player')
const suit = get('.astronaut')
suit.innerHTML = astronaut
const roll = get<HTMLButtonElement>('#roll')
const dialog = get<HTMLDialogElement>('dialog')
const sound = get('#sound')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const portrait = matchMedia('(max-aspect-ratio: 9/10)')
const tumble = makeDie(get('.cube'))
const icons = { start, star, gem, heart, chest }
const format = (n: number) => n.toLocaleString('en-US')
let game = newGame()
let best = 0
let muted = false
try {
    best = Number(localStorage.getItem('starhop.bestRun')) || 0
    muted = localStorage.getItem('starhop.muted') === 'true'
} catch { /* Storage is optional. */ }
function save() {
    try {
        localStorage.setItem('starhop.bestRun', String(best))
        localStorage.setItem('starhop.muted', String(muted))
    } catch { /* Still playable in memory. */ }
}

let audio: AudioContext | undefined
function tone(hz: number, length = .1, delay = 0) {
    if (muted || !window.AudioContext) return
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    const at = audio.currentTime + delay
    const osc = audio.createOscillator()
    const gain = audio.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(hz, at)
    osc.frequency.exponentialRampToValueAtTime(hz * 1.12, at + length)
    gain.gain.setValueAtTime(.001, at)
    gain.gain.linearRampToValueAtTime(.075, at + .009)
    gain.gain.exponentialRampToValueAtTime(.001, at + length)
    osc.connect(gain).connect(audio.destination)
    osc.start(at)
    osc.stop(at + length)
}
sound.setAttribute('aria-pressed', String(!muted))
sound.onclick = () => {
    muted = !muted
    sound.setAttribute('aria-pressed', String(!muted))
    save()
    tone(550)
}

const squares = tiles.map(tile => {
    const li = document.createElement('li')
    li.className = 'tile ' + tile
    li.innerHTML = '<img alt="" src="' + icons[tile] + '"><b></b>'
    track.append(li)
    return li
})

// Keep the same astronaut on screen, including while the board changes orientation.
let positions: { x: number, y: number }[] = []
const motion = { from: 0, to: 0, progress: 1, compression: 0, impact: 0 }
function pose() {
    const { from, to, progress: t, compression, impact } = motion
    const a = positions[from], b = positions[to]
    const dx = b.x - a.x, dy = b.y - a.y
    const arc = 4 * t * (1 - t)
    const lift = (dy ? .67 : .5) * (reduced.matches ? .75 : 1)
    // Vertical hops bow toward the middle so the ascent reads even on the way down.
    const bend = dy ? -Math.sign(dy) * (reduced.matches ? 15 : 22) * arc : 0
    const lean = reduced.matches ? 0 : (Math.sign(dx) || -Math.sign(dy)) * arc * 8
    player.style.transform = `translate3d(${a.x + dx * t}px, ${a.y + dy * t}px, 0) translateY(${impact}%)`
    suit.style.transform = `translate(${bend}%, ${-100 * lift * arc}%) rotate(${lean}deg) scale(${1 + compression * .65}, ${1 - compression})`
    player.style.setProperty('--air', String(arc))
}
function highlight(index: number) {
    for (const [i, tile] of squares.entries()) {
        tile.classList.toggle('current', i === index)
        if (i === index) tile.setAttribute('aria-current', 'step')
        else tile.removeAttribute('aria-current')
    }
}
function resize() {
    squares.forEach((square, index) => {
        const [x, y] = cell(index, portrait.matches ? 4 : 6)
        square.style.gridArea = (y + 1) + ' / ' + (x + 1)
    })
    positions = squares.map(tile => ({
        x: tile.offsetLeft + track.offsetLeft, y: tile.offsetTop + track.offsetTop
    }))
    player.style.width = squares[0].offsetWidth + 'px'
    player.style.height = squares[0].offsetHeight + 'px'
    pose()
}
window.addEventListener('resize', resize)
function refresh() {
    get('#best').textContent = format(best)
    get('#rolls').textContent = String(game.rolls + game.bonus)
    document.body.classList.toggle('boost', game.bonus > 0)
    get('#bonus').hidden = !game.bonus
    get('#bonus').textContent = '2× Points · ' + game.bonus + ' left'
    squares.forEach((square, i) => {
        const tile = tiles[i]
        const value = rewards[tile] * (game.bonus ? 2 : 1)
        square.lastElementChild!.textContent = tile === 'start' ? 'Start' :
            tile === 'chest' && !game.bonus ? 'Bonus' : '+' + value
        square.setAttribute('aria-label', (i + 1) + '. ' + tile + ', ' + value + ' points')
    })
    motion.from = motion.to = game.position
    highlight(game.position)
    pose()
}
function burst(from: HTMLElement, count: number) {
    if (reduced.matches) return
    const box = from.getBoundingClientRect()
    for (let i = 0; i < count; i++) {
        const particle = document.createElement('i')
        const angle = i * 2 * Math.PI / count
        const distance = box.width * (.42 + Math.random() * .64)
        document.body.append(particle)
        gsap.set(particle, { position:'fixed', pointerEvents:'none', zIndex:4,
            top: box.top + box.height / 2, left:box.left + box.width / 2,
            width:8, height:12, borderRadius:3, background:['#ffdc21','#12fffe','#ff72b5','#fff'][i%4] })
        gsap.to(particle, { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance,
            opacity:0, rotation:400, duration:.6 + Math.random() * .5, onComplete: () => particle.remove() })
    }
}
async function hop(index: number, step: number, final: boolean) {
    const gentle = reduced.matches
    const target = squares[index]
    motion.from = motion.to
    motion.to = index
    motion.progress = 0
    const jump = gsap.timeline({ onUpdate: pose })
    if (step === 1) {
        jump.to(motion, { compression:gentle ? .07 : .13, duration:.11, ease:'power2.in' })
    }
    const flight = final ? .43 : .36
    const depth = gentle ? 2 : 4
    const rebound = { duration:final ? .2 : .09, ease:gentle ? 'power1.out' : 'back.out(1.5)' }
    jump.to(motion, { progress:1, duration:flight, ease:'none' })
        .to(motion, { compression:0, duration:.08 }, '<')
        .call(() => highlight(index), [], '<' + flight * .56)
        .call(() => tone(340 + 50 * step))
        // The feet and the top of the tile depress together on contact.
        .to(motion, { compression:gentle ? .07 : .14, impact:depth, duration:.065, ease:'power1.out' })
        .to(target, { yPercent:depth, duration:.065, ease:'power1.out' }, '<')
        .to(motion, { compression:0, impact:0, ...rebound })
        .to(target, { yPercent:0, ...rebound }, '<')
    await jump
}

function modal(title: string, content: string, button: string) {
    get('#title').textContent = title
    get('#details').innerHTML = content
    get('#ok').textContent = button
    dialog.showModal()
}
function again() {
    game = newGame()
    get('#score').textContent = '0'
    get('[role=status]').textContent = 'New run. 10 rolls left.'
    roll.textContent = 'Roll dice'
    refresh()
    roll.focus({ preventScroll:true })
}
get('#help').onclick = () => {
    modal('How to play',
        '<p>Take 10 rolls to beat your best score. Hop clockwise and collect the points on the tile where you land.</p>' +
        '<p><img src="' + star + '" alt="Star"> 100　<img src="' + gem + '" alt="Gem"> 200　<img src="' + heart + '" alt="Heart"> 300</p>' +
        '<p>Land on <strong>Start</strong> for 50 points or <strong>Bonus</strong> for 500 points and three extra rolls at double points. Bonus rolls can’t trigger another bonus.</p>' +
        '<p>Tap Roll dice or press Space to play.</p>', 'Got it')
}
get('#ok').onclick = () => dialog.close()
dialog.addEventListener('close', () => {
    if (!game.rolls && !game.bonus && !roll.disabled) again()
})

async function takeTurn() {
    if (roll.disabled || dialog.open) return
    if (!game.rolls && !game.bonus) return again()
    roll.disabled = true
    get<HTMLButtonElement>('#help').disabled = true
    roll.textContent = 'Rolling…'
    const die = 1 + Math.floor(Math.random() * 6)
    const next = advance(game, die)
    const points = next.score - game.score
    const bonus = !game.bonus && next.bonus > 0
    tone(190)
    await tumble(die, reduced.matches)
    roll.textContent = 'Rolled ' + die
    for (let i = 1; i <= die; i++) await hop((game.position + i) % tiles.length, i, i === die)
    game = next
    const record = !game.rolls && !game.bonus && game.score > best
    if (record) {
        best = game.score
        save()
    }
    refresh()
    const tile = squares[game.position]
    burst(tile, bonus ? 64 : 19)
    const gain = get('#gain')
    gain.textContent = '+' + format(points)
    gsap.fromTo(gain,{ opacity:1, y:0 }, { opacity:0, y:reduced.matches ? 0 : -26, delay:.45, duration:.42, overwrite:true })
    const counter = { score:game.score - points }
    gsap.to(counter, { score:game.score, duration:reduced.matches ? 0 : .4,
        onUpdate:() => { get('#score').textContent = format(Math.round(counter.score)) } })
    get('[role=status]').textContent = 'Rolled ' + die + '. +' + points + ' points. ' +
        game.score + ' total. ' + (game.bonus ? game.bonus + ' double rolls. ' : '') + game.rolls + ' regular rolls left.'
    const notes = bonus ? [523,659,784,1046,1318] : [659,880]
    notes.forEach((hz,i) => tone(hz,.22,i * .085))
    if (bonus) {
        if (!reduced.matches) gsap.from('.board', { scale:.96, duration:.55, ease:'back.out(3)' })
        modal('Bonus round!', '<img src="' + chest + '" alt=""><p>+500 points! You earned <strong>3 extra rolls</strong> worth <strong>double points</strong>.</p>', 'Let’s hop')
    }
    if (!game.rolls && !game.bonus) {
        await new Promise(resolve => setTimeout(resolve, 760))
        modal(record ? 'New best!' : 'Run complete', '<p class="total">' + format(game.score) + '</p><p>Best score · ' + format(best) + '</p>', 'Play again')
    }
    roll.textContent = 'Roll dice'
    roll.disabled = false
    get<HTMLButtonElement>('#help').disabled = false
}
roll.onclick = takeTurn
window.addEventListener('keydown', event => {
    if (dialog.open || event.code !== 'Space' || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.target instanceof HTMLButtonElement && event.target !== roll && event.target.matches(':focus-visible')) return
    event.preventDefault()
    if (!event.repeat) void takeTurn()
})

resize()
refresh()
if (!reduced.matches) {
    gsap.from('.board', { y:24, opacity:0, duration:.48, ease:'power2.out' })
    gsap.from('.tile', { scale:.86, stagger:.022, duration:.34, ease:'back.out(2)' })
}
