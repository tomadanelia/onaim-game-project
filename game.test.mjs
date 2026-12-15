import { test } from 'node:test'
import assert from 'node:assert/strict'
import { advance, cell, newGame, tiles } from './src/game.ts'

test('the clockwise path closes on both layouts with no repeats or gaps', () => {
    assert.equal(tiles.length, 16)
    for (const columns of [4, 6]) {
        const path = tiles.map((_, i) => cell(i, columns))
        assert.equal(new Set(path.map(String)).size, 16)
        path.forEach(([x,y], i) => {
            const [nx,ny] = path[(i + 1) % path.length]
            assert.equal(Math.abs(nx - x) + Math.abs(ny - y), 1)
            assert.ok(x === 0 || x === columns - 1 || y === 0 || y === 9 - columns)
        })
    }
})
test('moving past Start only collects the landing reward', () => {
    const game = { ...newGame(), position: 14 }
    assert.deepEqual(advance(game, 3), { position:1, score:100, rolls:9, bonus:0 })
    assert.equal(advance(game, 2).score, 50)
    assert.throws(() => advance(game, 7))
})
test('a last-roll bonus awards exactly three extra double rolls', () => {
    let game = advance({ ...newGame(), rolls:1 }, 4)
    assert.deepEqual(game, { position:4, score:500, rolls:0, bonus:3 })
    game = advance(game, 1)
    assert.equal(game.score, 700)
    game = advance(game, 1)
    assert.equal(game.score, 1300)
    game = advance(game, 1)
    assert.equal(game.score, 1700)
    assert.throws(() => advance(game, 1))
})
test('a bonus cannot restart itself and regular play resumes', () => {
    let game = newGame()
    for (const step of [4, 6, 6, 4]) game = advance(game, step)
    assert.equal(game.bonus, 0)
    assert.equal(game.rolls, 9)
    assert.equal(advance(game, 1).score - game.score, 100)
})
