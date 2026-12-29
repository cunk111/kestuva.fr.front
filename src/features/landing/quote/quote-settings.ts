// Where the words of the Quote stand in the scene, seen from the starting view, in scene units. Tom
// chose these by eye.
export const QUOTE_WIDTH = 9.8
// From the centre of the island to the middle of the words.
export const QUOTE_BEHIND = 14
export const QUOTE_TO_THE_LEFT = 3.8
export const QUOTE_HEIGHT = 8.3

// The circle that the seaplane flies by Day: how far from the centre of the island, and how high.
export type FlightCircle = { radius: number; height: number }

// Wide enough to pass behind the words of a wide screen. On a tall one, it would be out of the view
// most of the time (plan 005, D4).
export const WIDE_SCREEN_CIRCLE: FlightCircle = { radius: 22, height: 8 }
export const TALL_SCREEN_CIRCLE: FlightCircle = { radius: 12, height: 7 }
