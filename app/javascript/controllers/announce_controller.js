import { Controller } from "@hotwired/stimulus"

// The release banner under the header. It drifts in once per release and stays
// gone after it is dismissed or tried; the choice is kept in localStorage under
// a key that names the release, so the next release announces itself afresh.
export default class extends Controller {
  static values = { key: String }

  connect() {
    if (this.seen) return
    this.element.hidden = false
    // One frame later, so the slide-in transition has a starting point.
    requestAnimationFrame(() => requestAnimationFrame(() => this.element.classList.add("in")))
  }

  // Switches the generator to a sloped front, the way choosing it by hand would.
  try() {
    const shape = document.querySelector('[data-generator-target="shape"]')
    if (shape) {
      shape.value = "sloped"
      shape.dispatchEvent(new Event("change", { bubbles: true }))
      shape.focus({ preventScroll: true })
      shape.scrollIntoView({ behavior: "smooth", block: "center" })
    }
    this.dismiss()
  }

  dismiss() {
    this.seen = true
    this.element.classList.remove("in")
    this.element.classList.add("out")
    const hide = () => { this.element.hidden = true }
    this.element.addEventListener("transitionend", hide, { once: true })
    setTimeout(hide, 600) // in case transitionend never comes, e.g. the tab is in the background
  }

  get seen() {
    try { return localStorage.getItem(this.keyValue) === "1" } catch { return false }
  }

  set seen(value) {
    try { localStorage.setItem(this.keyValue, value ? "1" : "") } catch { /* private mode: show it again next time */ }
  }
}
