export const tiles = [
    'start', 'star', 'gem', 'heart', 'chest', 'star',
    'heart', 'gem', 'star', 'gem', 'heart', 'star',
    'gem', 'heart', 'star', 'gem',
] as const

export const rewards = { start: 50, star: 100, gem: 200, heart: 300, chest: 500 }
export const newGame = () => ({ position: 0, score: 0, rolls: 10, bonus: 0 })
export type Game = ReturnType<typeof newGame>

export function advance(game: Game, die: number) {
    if (!Number.isInteger(die) || die < 1 || die > 6) throw new RangeError('Invalid roll')
    if (game.rolls + game.bonus === 0) throw new Error('Run complete')
    const position = (game.position + die) % tiles.length
    const tile = tiles[position]
    const points = rewards[tile] * (game.bonus ? 2 : 1)
    return {
        position,
        score: game.score + points,
        rolls: game.rolls - (game.bonus ? 0 : 1),
        bonus: game.bonus ? game.bonus - 1 : tile === 'chest' ? 3 : 0,
    }
}

// Fold the same clockwise path around either a landscape or portrait board.
export function cell(index: number, columns: number) {
    const right = columns - 1
    const bottom = tiles.length / 2 - right
    if (index < right) return [index, 0]
    if (index < right + bottom) return [right, index - right]
    if (index < right * 2 + bottom) return [right * 2 + bottom - index, bottom]
    return [0, tiles.length - index]
}
