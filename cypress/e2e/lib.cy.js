// The pure modules behind the preview and the trace, tested without a page.
import { tabCount, isoBox } from "../../app/javascript/lib/iso_box"
import { chain } from "../../app/javascript/lib/laser_trace"
import { slopedProfile, slopeProblem } from "../../app/javascript/lib/sloped_profile"
import { isoSlopedBox } from "../../app/javascript/lib/iso_sloped_box"

describe("tabCount", () => {
  it("is odd and at least three, counted the way laser-cutter counts", () => {
    expect(tabCount(5, 0.735)).to.eq(9)
    expect(tabCount(3, 0.735)).to.eq(7)
    expect(tabCount(1, 5)).to.eq(3)
    expect(tabCount(4, 1)).to.eq(5) // an exact fit still gets one more, then is made odd
    for (let length = 1; length < 40; length += 0.7) expect(tabCount(length, 0.6) % 2).to.eq(1)
  })
})

describe("isoBox", () => {
  const box = { width: 5, height: 3, depth: 4, thickness: 0.245, notch: 0, units: "in", hot: null }
  const count = (markup, cls) => markup.split(`class="${cls}"`).length - 1

  it("draws three faces, their fingers and three dimensions for a closed box", () => {
    const { viewBox, markup } = isoBox({ ...box, lid: "full" })
    expect(count(markup, "face top") + count(markup, "face left") + count(markup, "face right")).to.eq(3)
    expect(count(markup, "finger")).to.be.greaterThan(20)
    expect(markup).to.contain(">5 in<").and.contain(">3 in<").and.contain(">4 in<")
    expect(viewBox.split(" ").map(Number).every(Number.isFinite)).to.eq(true)
  })

  it("opens the box and floats the lid for a lid that lifts off", () => {
    const closed = isoBox({ ...box, lid: "full" }).markup
    const plain = isoBox({ ...box, lid: "plain" }).markup
    const back = isoBox({ ...box, lid: "back" }).markup
    expect(plain).to.contain('class="inside floor"')
    expect(closed).not.to.contain('class="inside floor"')
    expect(count(back, "finger")).to.be.greaterThan(count(plain, "finger"))
    expect(count(closed, "finger")).to.be.greaterThan(count(back, "finger"))
  })

  it("raises tabs on the back wall where a back lid has its slots", () => {
    const slots = (tabCount(5, 3 * 0.245) - 1) / 2 // every other notch along the far edge of the lid
    expect(count(isoBox({ ...box, lid: "back" }).markup, "tab")).to.eq(slots)
    expect(count(isoBox({ ...box, lid: "plain" }).markup, "tab")).to.eq(0)
    expect(count(isoBox({ ...box, lid: "full" }).markup, "tab")).to.eq(0)
  })

  it("draws a box in millimetres at the same size as in inches, so its lines keep their width", () => {
    const inches = isoBox({ ...box, lid: "full" })
    const mm = isoBox({ ...box, width: 127, height: 76.2, depth: 101.6, thickness: 6.223, units: "mm", lid: "full" })
    expect(mm.viewBox).to.eq(inches.viewBox)
    expect(mm.markup).to.contain(">127 mm<").and.contain(">76.2 mm<").and.contain(">101.6 mm<")
  })

  it("marks the dimension being edited and labels millimetres", () => {
    const { markup } = isoBox({ ...box, lid: "full", units: "mm", hot: "depth" })
    expect(count(markup, "dim hot")).to.eq(1)
    expect(markup).to.contain(">4 mm<")
  })
})

describe("chain", () => {
  it("orders lines end to start and flips the ones that point the wrong way", () => {
    const lines = [[0, 0, 1, 0], [5, 5, 6, 5], [2, 0, 1, 0]]
    expect(chain(lines)).to.deep.eq([[0, 0, 1, 0], [1, 0, 2, 0], [5, 5, 6, 5]])
  })

  it("leaves very large drawings in the order they came", () => {
    const lines = [[9, 9, 8, 8], [0, 0, 1, 1], [7, 7, 6, 6]]
    expect(chain(lines, 2)).to.eq(lines)
  })
})

describe("slopedProfile", () => {
  const box = { depth: 6, height: 4, frontHeight: 1, slope: 45, thickness: 0.25 }
  const close = (a, b) => expect(a).to.be.closeTo(b, 1e-9)

  it("computes the numbers laser-cutter's Sloped::Profile computes", () => {
    const p = slopedProfile(box)
    close(p.topDepth, 3)
    close(p.slopeLength, 3 * Math.SQRT2)
    expect(p.outline.map((point) => point.map((c) => Number(c.toFixed(9))))).to.deep.eq([[0, 0], [6, 0], [6, 4], [3, 4], [0, 1]])
    close(p.lengths.top, 3 + 0.25 * Math.SQRT2)
    close(p.lengths.front, 1 + 0.25 * Math.SQRT2)
    close(p.lengths.tilted, 3 * Math.SQRT2 - 0.5)
  })

  it("meets each strip on the outside, with no gap and no overlap", () => {
    const p = slopedProfile(box)
    const out = ([x, y]) => [x - 0.25 * Math.sin(p.angle), y + 0.25 * Math.cos(p.angle)]
    const [low, high] = p.span.map(out)
    close(high[0], 6 - p.lengths.top); close(high[1], 4)
    close(low[0], 0); close(low[1], p.lengths.front)
  })

  it("drops a strip of zero size", () => {
    const wedge = slopedProfile({ ...box, frontHeight: 0, slope: (Math.atan(4 / 6) * 180) / Math.PI })
    expect(wedge.outline).to.have.length(3)
    expect([wedge.lengths.top, wedge.lengths.front]).to.deep.eq([0, 0])
  })

  it("refuses what cannot be built", () => {
    for (const bad of [{ slope: 0 }, { slope: 90 }, { slope: 20 }, { frontHeight: 4 }, { frontHeight: -1 }, { thickness: 0 }]) {
      expect(slopedProfile({ ...box, ...bad }), JSON.stringify(bad)).to.eq(null)
    }
  })
})

describe("isoSlopedBox", () => {
  const box = { width: 5, height: 4, depth: 6, frontHeight: 1, slope: 45, thickness: 0.25, notch: 0, units: "in", hot: null }
  const draw = (extra = {}) => { const b = { ...box, ...extra }; return isoSlopedBox(b, slopedProfile(b), tabCount) }
  const count = (markup, cls) => markup.split(`class="${cls}"`).length - 1

  it("draws the side, the front strip, the tilted panel and the top strip, with fingers", () => {
    const { viewBox, markup } = draw({ lid: "full" })
    expect(count(markup, "face right") + count(markup, "face left") + count(markup, "face tilted") + count(markup, "face top")).to.eq(4)
    expect(count(markup, "finger")).to.be.greaterThan(20)
    expect(markup).to.contain(">5 in<").and.contain(">4 in<").and.contain(">6 in<").and.contain(">1 in<").and.contain(">45°<")
    expect(viewBox.split(" ").map(Number).every(Number.isFinite)).to.eq(true)
  })

  it("lifts the tilted panel off for a plain lid", () => {
    expect(draw({ lid: "plain" }).markup).to.contain('class="inside floor"')
    expect(draw({ lid: "full" }).markup).not.to.contain('class="inside floor"')
  })

  // A plain lid lies on the side walls: a rectangle with no tabs, and none drawn after it.
  it("draws the lifted plain lid without tabs", () => {
    const afterTilted = (markup) => markup.slice(markup.indexOf('class="face tilted"'))
    expect(count(afterTilted(draw({ lid: "plain" }).markup), "finger")).to.eq(0)
    expect(count(afterTilted(draw({ lid: "full" }).markup), "finger")).to.be.greaterThan(0)
  })

  it("leaves out a strip of zero size", () => {
    const { markup } = draw({ lid: "full", frontHeight: 0, slope: (Math.atan(4 / 6) * 180) / Math.PI })
    expect(count(markup, "face left") + count(markup, "face top")).to.eq(0)
    expect(markup).to.contain(">33.7°<")
  })

  it("draws a box in millimetres at the same size as in inches", () => {
    const mm = { width: 127, height: 101.6, depth: 152.4, frontHeight: 25.4, thickness: 6.35, units: "mm" }
    expect(draw({ ...mm, lid: "full" }).viewBox).to.eq(draw({ lid: "full" }).viewBox)
  })

  it("marks the dimension being edited", () => {
    expect(count(draw({ lid: "full", hot: "slope" }).markup, "dim hot")).to.eq(1)
  })
})

describe("slopeProblem", () => {
  const box = { height: 3, depth: 5, thickness: 0.125, slope: 45, frontHeight: 1, lid: "full", unit: "in" }

  it("passes a box that can be drawn, from a front of zero too", () => {
    expect(slopeProblem(box)).to.eq("")
    expect(slopeProblem({ ...box, frontHeight: 0, slope: 60, lid: "plain" })).to.eq("")
  })

  it("says what is wrong in the words BoxRequest uses", () => {
    expect(slopeProblem({ ...box, slope: 90 })).to.eq("Slope needs an angle above 0 and below 90 degrees.")
    expect(slopeProblem({ ...box, slope: NaN })).to.eq("Slope needs an angle above 0 and below 90 degrees.")
    expect(slopeProblem({ ...box, frontHeight: NaN })).to.eq("Front height needs a number, zero or more.")
    expect(slopeProblem({ ...box, frontHeight: 3 })).to.eq("Front height has to be lower than the height of the box.")
    expect(slopeProblem({ ...box, lid: "back" })).to.eq("A sloped box cannot have the lid with tabs along the back.")
    expect(slopeProblem({ ...box, slope: 20 })).to.eq(
      "At 20° the slope runs 5.49 in back, deeper than the box. Make the slope steeper, the front taller, or the box deeper."
    )
  })

  it("rounds a tie the way BoxRequest does", () => {
    expect(slopeProblem({ ...box, slope: 2.675 })).to.match(/^At 2\.67° the slope runs/)
  })

  // The same box BoxRequest refuses: the strips cut the sloped panel short until nothing is left.
  it("refuses a slope that leaves nothing of the sloped panel", () => {
    const tight = { ...box, depth: 4, thickness: 0.245, frontHeight: 2.75 }
    expect(slopeProblem(tight)).to.eq("At 45° from a front of 2.75 in, nothing is left of the sloped panel in this material. Make the front lower.")
    expect(slopeProblem({ ...tight, frontHeight: 2 })).to.eq("")
  })
})
