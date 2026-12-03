const KEY = "makeabox:announce:5.0"
const banner = () => cy.get("aside.announce")

describe("the release banner", () => {
  beforeEach(() => {
    cy.clearLocalStorage()
    cy.visit("/")
  })

  it("floats in under the header and draws the sloped box", () => {
    banner().should("be.visible").and("have.class", "in")
    banner().should("have.css", "animation-name", "bob")
    banner().find(".slope").should("have.css", "stroke-dashoffset", "0px")
    cy.screenshot("announce", { capture: "viewport" })
  })

  it("floats centred under the header on a wide screen", () => {
    banner().should("have.class", "in").should("have.css", "position", "fixed").then(($banner) => {
      const box = $banner[0].getBoundingClientRect()
      const middle = $banner[0].ownerDocument.documentElement.clientWidth / 2 // the viewport less its scrollbar
      expect(box.width).to.be.greaterThan(560)
      expect(Math.abs(box.left + box.width / 2 - middle)).to.be.lessThan(2)
    })
  })

  for (const [width, height] of [[1000, 800], [390, 844]]) {
    it(`sits above the heading, lined up with it, at ${width}px`, () => {
      cy.viewport(width, height)
      // Where the layout puts it: the slide-in and the bob only move it visually, so measure with them off.
      banner().should("have.class", "in").should("have.css", "position", "relative")
      cy.get(".hero h1").then(($h1) => {
        const heading = $h1[0].getBoundingClientRect()
        const el = Cypress.$("aside.announce")[0]
        el.style.transition = el.style.animation = "none"
        el.style.transform = el.style.translate = el.style.rotate = "none"
        const box = el.getBoundingClientRect()
        expect(box.bottom).to.be.at.most(heading.top)
        expect(Math.abs(box.left - heading.left)).to.be.lessThan(2)
      })
    })
  }

  // Where the layout puts something: the slide-in and the bob only move it visually.
  const settled = () => banner().should("have.class", "in").then(($banner) => {
    const el = $banner[0]
    el.style.transition = el.style.animation = "none"
    el.style.transform = el.style.translate = el.style.rotate = "none"
  })
  const rect = (selector) => Cypress.$(`aside.announce ${selector}`)[0].getBoundingClientRect()

  it("keeps the text and both buttons on one row when wide, with the checkbox under the text", () => {
    settled().then(() => {
      const line = rect(".line")
      const middle = (r) => r.top + r.height / 2
      expect(Math.abs(middle(rect(".try")) - middle(line))).to.be.lessThan(4)
      expect(Math.abs(middle(rect(".comment")) - middle(line))).to.be.lessThan(4)
      expect(Math.abs(rect(".never input").left - line.left)).to.be.lessThan(1)
      expect(rect(".never").top).to.be.greaterThan(line.bottom)
    })
  })

  it("wraps the text beside the buttons when narrower, with the checkbox centred", () => {
    cy.viewport(800, 800)
    settled().then(() => {
      const plank = rect(".plank")
      const words = rect(".words")
      expect(words.width / plank.width).to.be.within(0.35, 0.65)
      expect(rect(".try").left).to.be.greaterThan(words.right)
      // Centred in the plank's content box: inside the slope's padding and the wood edge.
      const css = getComputedStyle(Cypress.$("aside.announce .plank")[0])
      const px = (name) => parseFloat(css[name])
      const content = (plank.left + px("borderLeftWidth") + px("paddingLeft") + plank.right - px("borderRightWidth") - px("paddingRight")) / 2
      const never = rect(".never")
      expect(Math.abs(never.left + never.width / 2 - content)).to.be.lessThan(4)
    })
  })

  it("switches the generator to a sloped front when tried", () => {
    banner().find(".try").click()
    cy.get('[data-generator-target="shape"]').should("have.value", "sloped")
    cy.get('[data-generator-target="sloped"]').should("be.visible")
    banner().should("have.attr", "hidden")
    cy.window().then((win) => expect(win.localStorage.getItem(KEY)).to.be.null)
  })

  it("opens the discussion when Comment is clicked", () => {
    banner().find(".comment").click()
    cy.get("dialog#discussion").should("have.attr", "open")
    cy.location("hash").should("eq", "#discussion")
    banner().should("have.attr", "hidden")
  })

  it("comes back on the next page load unless told not to", () => {
    banner().find(".close").click()
    banner().should("have.attr", "hidden")
    cy.reload()
    banner().should("be.visible").and("have.class", "in")
  })

  it("stays gone once Do not show again is ticked", () => {
    banner().find(".never input").check()
    cy.window().then((win) => expect(win.localStorage.getItem(KEY)).to.eq("1"))
    // The server renders it hidden anyway, so prove the controller ran and read its key.
    cy.visit("/", { onBeforeLoad: (win) => cy.spy(win.Storage.prototype, "getItem").as("getItem") })
    cy.get("@getItem").should("have.been.calledWith", KEY)
    banner().should("not.have.class", "in").and("have.attr", "hidden")
    cy.get('[data-generator-target="shape"]').should("have.value", "upright")
  })

  it("forgets the choice when the box is unticked again", () => {
    banner().find(".never input").check().uncheck()
    cy.window().then((win) => expect(win.localStorage.getItem(KEY)).to.be.null)
  })
})
