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
      // Measure once it has landed: transform settles to none when the slide-in ends.
      banner().should("have.class", "in").should("have.css", "position", "relative").and("have.css", "transform", "none")
      cy.get(".hero h1").then(($h1) => {
        const heading = $h1[0].getBoundingClientRect()
        const box = Cypress.$("aside.announce")[0].getBoundingClientRect()
        expect(box.bottom).to.be.at.most(heading.top)
        expect(Math.abs(box.left - heading.left)).to.be.lessThan(2)
      })
    })
  }

  it("switches the generator to a sloped front when tried", () => {
    banner().find(".try").click()
    cy.get('[data-generator-target="shape"]').should("have.value", "sloped")
    cy.get('[data-generator-target="sloped"]').should("be.visible")
    banner().should("not.be.visible")
    cy.window().then((win) => expect(win.localStorage.getItem(KEY)).to.eq("1"))
  })

  it("stays gone once dismissed", () => {
    banner().find(".close").click()
    banner().should("have.attr", "hidden")
    // The server renders it hidden anyway, so prove the controller ran and read its key.
    cy.visit("/", { onBeforeLoad: (win) => cy.spy(win.Storage.prototype, "getItem").as("getItem") })
    cy.get("@getItem").should("have.been.calledWith", KEY)
    banner().should("not.have.class", "in").and("have.attr", "hidden")
    cy.get('[data-generator-target="shape"]').should("have.value", "upright")
  })
})
