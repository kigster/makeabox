import { Controller } from "@hotwired/stimulus"

// The release banner under the header. It drifts in once per release and stays
// gone after it is dismissed or tried; the choice is kept in localStorage under
// a key that names the release, so the next release announces itself afresh.
export default class extends Controller {
  static values = { key: String }
  static outlets = ["generator"]

  connect() {
    if (this.seen) return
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

  dismiss() {
    this.seen = true
    this.element.classList.remove("in")
    this.element.classList.add("out")
    const hide = () => { this.element.hidden = true }
    this.element.addEventListener("transitionend", hide, { once: true })
    setTimeout(hide, 600) // reduced motion turns every transition off (base.css), so transitionend never comes
  }

  get seen() {
    try { return localStorage.getItem(this.keyValue) === "1" } catch { return false }
  }

  set seen(value) {
    try { localStorage.setItem(this.keyValue, value ? "1" : "") } catch { /* private mode: show it again next time */ }
  }
}
