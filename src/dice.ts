import { gsap } from 'gsap'

const faces = [
    { dots: [5], x: 0, y: 0 },
    { dots: [1, 9], x: 0, y: 90 },
    { dots: [1, 5, 9], x: 90, y: 0 },
    { dots: [1, 3, 7, 9], x: -90, y: 0 },
    { dots: [1, 3, 5, 7, 9], x: 0, y: -90 },
    { dots: [1, 3, 4, 6, 7, 9], x: 0, y: 180 },
]

export function makeDie(cube: HTMLElement) {
    for (const face of faces) {
        const side = document.createElement('div')
        side.className = 'face'
        side.style.transform = 'rotateY(' + face.y + 'deg) rotateX(' + face.x + 'deg) translateZ(4.5em)'
        for (const dot of face.dots) {
            const pip = document.createElement('i')
            pip.style.gridArea = Math.ceil(dot / 3) + ' / ' + (1 + (dot - 1) % 3)
            side.append(pip)
        }
        cube.append(side)
    }
    // Fill the gaps behind the rounded corners as the cube tumbles.
    for (const axis of ['X', 'Y', 'Z']) {
        for (let layer = -3; layer <= 3; layer++) {
            const core = document.createElement('div')
            core.className = 'core'
            const angle = axis === 'Z' ? '' : 'rotate' + axis + '(90deg)'
            core.style.transform = angle + ' translateZ(' + layer + 'em)'
            cube.append(core)
        }
    }
    const rotation = { x: 0, y: 90 }
    function shade(value: number) {
        // Which physical faces point right and up when this value faces the player.
        const right = [2, 6, 2, 2, 1, 5][value - 1]
        const top = [3, 3, 6, 1, 3, 3][value - 1]
        faces.forEach((_, i) => {
            cube.children[i].classList.toggle('side', i + 1 === right)
            cube.children[i].classList.toggle('top', i + 1 === top)
        })
    }
    shade(5)
    function draw() {
        cube.style.transform = 'rotateZ(-10deg) rotateX(-20deg) rotateY(-29deg) rotateX(' +
            rotation.x + 'deg) rotateY(' + rotation.y + 'deg)'
    }
    draw()
    return async (value: number, instant: boolean) => {
        const face = faces[value - 1]
        if (!instant) {
            gsap.timeline().to(cube.parentElement, { yPercent: -30, scale: 1.14, duration: .26 })
                .to(cube.parentElement, { yPercent: 0, scale: 1, duration: .42, ease: 'bounce.out' })
            await gsap.to(rotation, { x: 720 - face.x, y: 720 - face.y, duration: .68,
                ease: 'power2.out', onUpdate: draw })
        }
        rotation.x = -face.x
        rotation.y = -face.y
        shade(value)
        draw()
    }
}
