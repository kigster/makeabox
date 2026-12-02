// The side view of a box whose front slopes back, the same numbers
// laser-cutter's Sloped::Profile computes. Pure geometry, no state.
//
// Seen from the left, front to the left: a front strip Hf high, a tilted
// panel rising at the slope, a top strip Dt deep, the back H high, and the
// bottom D deep. Every length is of the inside outline.
//
// Where the tilted panel meets a strip the corner is obtuse: the strip runs
// past the corner over the end of the tilted panel, which stops short, so the
// outside faces meet. A strip of zero size is dropped.

const PRECISION = 1e-6

// { depth, height, frontHeight, slope (degrees), thickness }
// Returns null when the numbers do not make this shape, otherwise
// { angle, topDepth, slopeLength, outline, span, lengths }.
export function slopedProfile({ depth: D, height: H, frontHeight: Hf, slope, thickness: t }) {
  if (!(D > 0 && H > 0 && t > 0 && slope > 0 && slope < 90 && Hf >= 0 && Hf < H)) return null
  const angle = (slope * Math.PI) / 180
  const run = (H - Hf) / Math.tan(angle)
  if (run > D + PRECISION) return null

  const topDepth = D - run < PRECISION ? 0 : D - run
  const top = topDepth > 0, front = Hf > 0
  const topCut = top ? t / Math.tan(angle) : 0
  const frontCut = front ? t * Math.tan(angle) : 0
  const slopeLength = Math.hypot(run, H - Hf)
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)]

  // [depth from the front, height], counter-clockwise from the front of the bottom.
  const outline = [[0, 0], [D, 0], [D, H]]
  if (top) outline.push([D - topDepth, H])
  if (front) outline.push([0, Hf])

  return {
    angle,
    topDepth,
    slopeLength,
    outline,
    // The stretch of the slope the tilted panel covers, low end first.
    span: [[frontCut * cos, Hf + frontCut * sin], [run - topCut * cos, H - topCut * sin]],
    lengths: {
      tilted: slopeLength - frontCut - topCut,
      top: top ? topDepth + t / sin : 0,
      front: front ? Hf + t / cos : 0
    }
  }
}

// Why a sloped box cannot be drawn, in the words BoxRequest#check_slope uses;
// "" when it can. slope and frontHeight may be NaN for a blank or bad field.
// { height, depth, thickness, slope, frontHeight, lid, unit }
export function slopeProblem({ height, depth, thickness, slope, frontHeight, lid, unit }) {
  if (!(slope > 0 && slope < 90)) return "Slope needs an angle above 0 and below 90 degrees."
  if (!(frontHeight >= 0)) return "Front height needs a number, zero or more."
  if (frontHeight >= height) return "Front height has to be lower than the height of the box."
  if (lid === "back") return "A sloped box cannot have the lid with tabs along the back."
  const round = (value) => Number(value.toFixed(2))
  const run = (height - frontHeight) / Math.tan((slope * Math.PI) / 180)
  if (run > depth + PRECISION) {
    return `At ${round(slope)}° the slope runs ${round(run)} ${unit} back, deeper than the box. Make the slope steeper, the front taller, or the box deeper.`
  }
  // The strips cut the sloped panel short at both ends; laser-cutter refuses one with nothing left.
  const profile = slopedProfile({ depth, height, frontHeight, slope, thickness })
  if (profile && profile.lengths.tilted > PRECISION) return ""
  return `At ${round(slope)}° from a front of ${round(frontHeight)} ${unit}, nothing is left of the sloped panel in this material. Make the front lower.`
}
