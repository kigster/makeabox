import { Controller } from "@hotwired/stimulus"

// The release banner under the header. It drifts in on every page load until
// the visitor ticks "Do not show again"; that choice is kept in localStorage
// under a key that names the release, so the next release announces itself
// afresh. Closing it, trying the feature or opening the discussion hides it
// for this page only.
export default class extends Controller {
  static values = { key: String }
  static targets = ["never"]
  static outlets = ["generator"]

  connect() {
    if (this.never) return
    this.element.hidden = false
    // Two frames later, so the slide-in transition has a starting point.
    requestAnimationFrame(() => requestAnimationFrame(() => this.element.classList.add("in")))
  }

  // Switches the generator to a sloped front, the way choosing it by hand
  // would. Through the outlet, a renamed generator throws here instead of the
  // button quietly doing nothing.
  try() {
    const generator = this.generatorOutlet
    generator.shapeTarget.value = "sloped"
    generator.reshape()
    generator.shapeTarget.focus({ preventScroll: true })
    generator.shapeTarget.scrollIntoView({ behavior: "smooth", block: "center" })
    this.dismiss()
  }

  // Saves the checkbox the moment it changes, so the choice holds even if the
  // visitor never closes the banner.
  remember() {
    this.never = this.neverTarget.checked
  }

  dismiss() {
    this.element.classList.remove("in")
    this.element.classList.add("out")
    const hide = () => { this.element.hidden = true }
    this.element.addEventListener("transitionend", hide, { once: true })
    setTimeout(hide, 600) // reduced motion turns every transition off (base.css), so transitionend never comes
  }

  get never() {
    try { return localStorage.getItem(this.keyValue) === "1" } catch { return false }
  }

  set never(value) {
    try {
      if (value) localStorage.setItem(this.keyValue, "1")
      else localStorage.removeItem(this.keyValue)
    } catch { /* private mode: it shows again next time */ }
  }
}
