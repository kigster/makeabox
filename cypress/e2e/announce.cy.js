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

  it("keeps its full width on a narrower screen, centred under the header", () => {
    cy.viewport(1000, 800)
    banner().should("have.class", "in").then(($banner) => {
      const box = $banner[0].getBoundingClientRect()
      expect(box.width).to.be.greaterThan(560)
      const middle = $banner[0].ownerDocument.documentElement.clientWidth / 2 // the viewport less its scrollbar
      expect(Math.abs(box.left + box.width / 2 - middle)).to.be.lessThan(2)
    })
  })

  it("switches the generator to a sloped front when tried", () => {
    banner().find(".try").click()
    cy.get('[data-generator-target="shape"]').should("have.value", "sloped")
    cy.get('[data-generator-target="sloped"]').should("be.visible")
    banner().should("not.be.visible")
    cy.window().then((win) => expect(win.localStorage.getItem(KEY)).to.eq("1"))
  })

  it("stays gone once dismissed", () => {
    banner().find(".close").click()
    banner().should("not.be.visible")
    cy.reload()
    banner().should("have.attr", "hidden")
    cy.get('[data-generator-target="shape"]').should("have.value", "upright")
  })
})
