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
