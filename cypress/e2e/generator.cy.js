const field = (name) => cy.get(`[name="box[${name}]"]`)

describe("making a box", () => {
  beforeEach(() => {
    cy.clearLocalStorage()
    cy.visit("/")
  })

  it("draws the preview and keeps it in step with the form", () => {
    cy.get(".stage svg polygon.face").should("have.length", 3)
    cy.get(".stage svg .dim text").first().should("have.text", "5 in")

    field("width").clear().type("8")
    cy.get(".stage svg .dim text").first().should("have.text", "8 in")
    cy.scrollTo("top")
    cy.screenshot("home", { capture: "viewport" })
  })

  it("animates the background and the heading", () => {
    const snapshot = ($canvas) => $canvas[0].toDataURL()
    cy.get("canvas.sparks").should(($canvas) => {
      const pixels = $canvas[0].getContext("2d").getImageData(0, 0, $canvas[0].width, $canvas[0].height).data
      expect(pixels.some((value) => value > 0)).to.eq(true)
    }).then(($canvas) => {
      const before = snapshot($canvas)
      // The particles move, so a later frame is a different picture.
      cy.get("canvas.sparks").should(($later) => expect(snapshot($later)).not.to.eq(before))
    })
    cy.get(".hero h1").should("have.css", "animation-name", "drift")
  })

  it("slides the sections up over the controls, and back down", () => {
    cy.contains("nav a", "How the sides join").click()
    cy.get("dialog#how").should("have.attr", "open")
    cy.get("dialog#how").should("have.class", "up")
    cy.get("dialog#how h2").should("have.text", "How the tabs work")
    cy.location("hash").should("eq", "#how")
    cy.get(".go").should("exist") // the controls stay where they are, underneath

    cy.contains("nav a", "Discussion").click()
    cy.get("dialog#discussion").should("have.attr", "open")
    cy.get("dialog#how").should("not.have.attr", "open")

    cy.get("dialog#discussion .x").click()
    cy.get("dialog#discussion").should("not.have.attr", "open")
    cy.location("hash").should("eq", "")
  })

  it("opens the panel named in the URL", () => {
    cy.visit("/#support")
    cy.get("dialog#support").should("have.attr", "open")
    cy.contains("dialog#support button", "Donate with PayPal").should("be.visible")
    cy.get("body").type("{esc}")
    cy.get("dialog#support").should("not.have.attr", "open")
  })

  it("converts every number when the units change", () => {
    cy.contains(".seg span", "mm").click()
    field("width").should("have.value", "127")
    field("thickness").should("have.value", "6.22")
    cy.get(".num span").first().should("have.text", "mm")
    cy.get(".chips button").first().should("have.text", "3 mm")
  })

  it("shrinks a long number until it fits its field", () => {
    const size = ($input) => parseFloat(getComputedStyle($input[0]).fontSize)
    field("width").then(($short) => {
      field("depth").clear().type("1016.125")
      field("depth").should(($long) => {
        expect($long[0].scrollWidth).to.be.at.most($long[0].clientWidth)
        expect(size($long)).to.be.lessThan(size($short))
      })
      field("depth").clear().type("4")
      field("depth").should(($back) => expect(size($back)).to.eq(size($short)))
    })
  })

  it("resets to a closed, upright 5 × 4 × 3 in box of 1/4 in material with the default kerf", () => {
    cy.contains(".seg span", "mm").click()
    field("width").clear().type("300")
    field("thickness").clear().type("6")
    field("lid").select("plain")
    cy.get('[data-generator-target="shape"]').select("sloped")
    cy.get(".sloped").should("be.visible")
    cy.contains(".field button", "Reset to defaults").click()
    cy.contains(".reset .confirm button", "Yes").click()

    cy.get(".reset .confirm").should("not.be.visible")
    cy.get('[name="box[units]"][value="in"]').should("be.checked")
    for (const [name, value] of [["width", "5"], ["height", "4"], ["depth", "3"], ["thickness", "0.25"], ["kerf", "0.026"]]) field(name).should("have.value", value)
    field("lid").should("have.value", "full")
    cy.get('[data-generator-target="shape"]').should("have.value", "upright")
    cy.get(".sloped").should("not.be.visible")
    cy.get(".stage svg polygon.tilted").should("not.exist")
    cy.get(".stage svg text").should("contain", "5 in").and("contain", "4 in").and("contain", "3 in")
  })

  it("keeps the box when the reset is answered No, or with Escape", () => {
    field("width").clear().type("7")
    cy.contains(".field button", "Reset to defaults").click()
    cy.get(".reset .confirm").should("be.visible").and("contain", "Reset to defaults?")
    cy.contains(".reset .confirm button", "No").should("be.focused").click()
    cy.get(".reset .confirm").should("not.be.visible")
    cy.contains(".field button", "Reset to defaults").should("be.focused").click()
    cy.focused().type("{esc}")
    cy.get(".reset .confirm").should("not.be.visible")
    field("width").should("have.value", "7")
  })

  it("closes the reset popup when focus moves on, and names it as an alert dialog", () => {
    cy.contains(".field button", "Reset to defaults").should("have.attr", "aria-controls", "reset-confirm").click()
    cy.get("#reset-confirm").should("be.visible").and("have.attr", "role", "alertdialog")
    cy.contains("#reset-confirm button", "Yes").focus()
    cy.get("#reset-confirm").should("be.visible") // moving within the popup keeps it open
    field("height").focus()
    cy.get("#reset-confirm").should("not.be.visible")
    cy.contains(".field button", "Reset to defaults").should("have.attr", "aria-expanded", "false")
  })

  it("reads a decimal comma, and converts it", () => {
    field("thickness").clear().type("0,25")
    cy.get(".hint").should("be.empty")
    field("width").clear().type("5,5")
    cy.contains(".seg span", "mm").click()
    field("width").should("have.value", "139.7")
    field("thickness").should("have.value", "6.35")
  })

  it("does not take a number with letters after it", () => {
    field("width").clear().type("5 in")
    cy.get(".hint").should("contain", "Width needs a number above zero")
    cy.get(".go").should("be.disabled")
  })

  it("sets the thickness from a stock size", () => {
    cy.contains(".chips button", "1/8″").click()
    field("thickness").should("have.value", "0.125")
    cy.contains(".chips button", "1/8″").should("have.attr", "aria-pressed", "true")
  })

  it("explains what is wrong and refuses to generate", () => {
    field("thickness").clear().type("9")
    cy.get(".hint").should("contain", "Thickness has to be smaller")
    cy.get(".go").should("be.disabled")

    field("height").clear()
    cy.get(".hint").should("contain", "Height needs a number above zero")
  })

  it("refuses a box with more notches than a laser can cut", () => {
    field("width").clear().type("100")
    field("thickness").clear().type("0.05")
    cy.get(".hint").should("contain", "669 notches along the longest side")
    cy.get(".go").should("be.disabled")
    // The preview keeps the last box it could draw, even when a field takes focus.
    field("width").focus()
    cy.get(".stage svg polygon.finger").its("length").should("be.lessThan", 1500)
  })

  it("counts the notches along a sloped panel longer than any side", () => {
    for (const name of ["width", "height", "depth"]) field(name).clear().type("10")
    field("thickness").clear().type("0.025")
    field("notch").clear()
    cy.get(".hint").should("be.empty")
    cy.get('[data-generator-target="shape"]').select("sloped")
    field("slope").clear().type("45")
    field("front_height").clear().type("0")
    cy.get(".hint").should("contain", "191 notches along the longest side")
    cy.get(".go").should("be.disabled")
  })

  it("starts from the defaults when what was saved is unusable", () => {
    for (const saved of ["null", "{oops", JSON.stringify({ width: "9", lid: "dome", page_size: "NOPE" })]) {
      cy.window().then((win) => win.localStorage.setItem("makeabox:settings:v1", saved))
      cy.reload()
      cy.get(".stage svg polygon.face").should("have.length", 3)
      field("lid").should("have.value", "full")
      field("page_size").should("have.value", "")
    }
    field("width").should("have.value", "9")
  })

  it("remembers the settings in this browser", () => {
    field("depth").clear().type("7.5")
    cy.contains(".seg span", "mm").click()
    cy.reload()
    field("depth").should("have.value", "190.5")
    cy.get('[name="box[units]"][value="mm"]').should("be.checked")

    cy.contains("button", "Kerf, page, margins").click()
    cy.contains("button", "Reset everything to defaults").click()
    field("depth").should("have.value", "4")
    cy.get('[name="box[units]"][value="in"]').should("be.checked")
  })

  it("offers the optional settings with the gem's defaults as placeholders", () => {
    cy.contains("button", "Kerf, page, margins").click()
    field("kerf").should("have.attr", "placeholder", "0.026")
    field("page_size").find("option").should("have.length.greaterThan", 10)
    cy.screenshot("settings", { capture: "viewport" })
    cy.contains("button", "Done").click()
    cy.get("dialog.sheet").first().should("not.have.attr", "open")
  })

  it("sets the kerf with a slider that colours itself by the value", () => {
    const slider = () => cy.get(".kerf-adjust input[type=range]")
    const slide = (value) => slider().invoke("val", value).trigger("input")
    cy.contains("button", "Kerf, page, margins").click()
    cy.contains(".kerf-adjust", "Kerf adjustment:")
    slider().should("have.value", "0.026").and("have.attr", "data-zone", "green") // starts at the default kerf
    cy.get("#kerf_fit").should("have.text", "About just right")

    for (const [value, zone, fit] of [
      ["0.03", "green", "About just right"],
      ["0.05", "yellow", "Likely to be too tight"],
      ["0.022", "yellow", "Likely to be loose"],
      ["0.07", "red", "Likely not fit at all"],
      ["0.01", "red", "Too loose, requires glue or screws"]
    ]) {
      slide(value)
      field("kerf").should("have.value", value)
      slider().should("have.attr", "data-zone", zone)
      cy.get("#kerf_fit").should("have.text", fit).and("have.attr", "data-zone", zone)
    }

    field("kerf").clear().type("0.04")
    slider().should("have.value", "0.04").and("have.attr", "data-zone", "green")
    cy.contains("button", "Done").click()
    cy.contains(".seg span", "mm").click()
    slider().should("have.attr", "max", "2.54").and("have.attr", "data-zone", "green")
    field("kerf").should("have.value", "1.02")
  })

  it("prints the box dimensions on the page unless told not to, and remembers that", () => {
    cy.contains("button", "Kerf, page, margins").click()
    cy.contains(".check label", "Include box dimensions?").find("input").should("be.checked").uncheck()
    cy.window().its("localStorage").invoke("getItem", "makeabox:settings:v1").should("contain", '"metadata":"0"')
    cy.reload()
    cy.get('.check input[type=checkbox]').should("not.be.checked")
  })

  it("says what went wrong, and recovers on the next try", () => {
    // Once only: the second Generate goes to the real server, untouched.
    cy.intercept({ method: "GET", url: "/box/stream*", times: 1 }, { headers: { "content-type": "text/event-stream" }, body: 'event: failed\ndata: {"message":"laser-cutter could not draw this box: no luck"}\n\n' }).as("stream")
    cy.get(".go").click()
    cy.wait("@stream")
    cy.get("dialog.cut").should("have.class", "failed")
    cy.get("dialog.cut .progress").should("contain", "no luck")
    cy.contains("button", "Download SVG").should("be.disabled")
    cy.get("dialog.cut .x").click()

    cy.get(".go").click()
    cy.contains("dialog.cut .progress", "Ready", { timeout: 10000 })
    cy.get("dialog.cut").should("not.have.class", "failed")
  })

  it("reports a lost connection", () => {
    cy.intercept("GET", "/box/stream*", { forceNetworkError: true })
    cy.get(".go").click()
    cy.get("dialog.cut .progress").should("contain", "makeabox stopped answering")
  })

  it("generates the drawing, traces it, and offers both files", () => {
    cy.get(".go").click()
    cy.get("dialog.cut").should("have.attr", "open")
    cy.get("dialog.cut h2").should("have.text", "5 × 3 × 4 in box")
    cy.contains("dialog.cut .progress", "Ready", { timeout: 10000 })
    cy.get("dialog.cut .progress").should("contain", "376 of 376 lines")
    cy.get(".cut-bed svg line.cut").should("have.length", 376)
    cy.contains("button", "Download SVG").should("be.enabled")
    cy.contains("button", "Download PDF").should("be.enabled")
    cy.screenshot("generated", { capture: "viewport" })

    cy.contains("button", "Download SVG").click()
    cy.get("dialog.cut").should("not.have.attr", "open")
    cy.readFile("tmp/cypress/downloads/makeabox-5x3x4in-0.245t.svg").should("contain", "<svg")
  })

  it("keeps the notch length between 0.2 in and a third of the shortest side", () => {
    cy.get(".field.notch .range").should("have.text", "0.2 to 1 in")
    field("notch").type("2")
    cy.get(".hint").should("contain", "Notch length has to be between 0.2 and 1 in")
    cy.get(".go").should("be.disabled")

    field("notch").clear().type("0.5")
    cy.get(".hint").should("be.empty")
    field("notch").type("{uparrow}{uparrow}{uparrow}{uparrow}{uparrow}{uparrow}{uparrow}{uparrow}{uparrow}{uparrow}{uparrow}{uparrow}")
    field("notch").should("have.value", "1")

    field("notch").clear().type("{uparrow}")
    field("notch").should("have.value", "0.785")
    cy.get(".go").click()
    cy.contains("dialog.cut dd", "0.785 in")
    cy.contains("dialog.cut .progress", "Ready", { timeout: 10000 })
  })

  it("offers a small box a range the server accepts at both ends", () => {
    for (const side of ["width", "height", "depth"]) field(side).clear().type("1")
    field("thickness").clear().type("0.1")
    cy.get(".field.notch .range").should("have.text", "0.16 to 0.33 in")

    for (const notch of ["0.33", "0.16"]) {
      field("notch").clear().type(notch)
      cy.get(".hint").should("be.empty")
      cy.request(`/box/download.svg?box[width]=1&box[height]=1&box[depth]=1&box[thickness]=0.1&box[units]=in&box[notch]=${notch}`).its("status").should("eq", 200)
    }
    field("notch").clear().type("0.34")
    cy.get(".go").should("be.disabled")
  })

  it("shows the range in millimetres", () => {
    cy.contains(".seg span", "mm").click()
    cy.get(".field.notch .range").should("have.text", "5 to 25.4 mm")
  })

  it("cuts a lid that lifts off", () => {
    field("lid").find("option:disabled").should("not.exist")
    field("lid").select("plain")
    cy.get(".go").click()
    cy.contains("dialog.cut .progress", "Ready", { timeout: 10000 })
    cy.get("dialog.cut .progress").should("contain", "248 of 248 lines")
    cy.contains("dialog.cut dd", "Lid, no tabs")
    cy.screenshot("lid", { capture: "viewport" })
  })

  it("downloads the PDF from the dialog, for the settings on the form", () => {
    field("width").clear().type("6")
    field("lid").select("plain")
    cy.intercept("GET", "/box/download.pdf*").as("pdf")
    cy.get(".go").click()
    cy.contains("dialog.cut .progress", "Ready", { timeout: 10000 })
    cy.contains("button", "Download PDF").click()
    cy.wait("@pdf").its("request.url").should("contain", "box%5Bwidth%5D=6").and("contain", "box%5Blid%5D=plain")
    cy.get("dialog.cut").should("not.have.attr", "open")
    cy.readFile("tmp/cypress/downloads/makeabox-6x3x4in-0.245t.pdf", "latin1").should("match", /^%PDF-/)
  })

  it("counts each click on a download button in Google Analytics", () => {
    cy.window().then((win) => { win.gtag = cy.stub().as("gtag") })
    cy.intercept("GET", "/box/download.pdf*", { statusCode: 422, body: "Stroke has to be above zero, or leave it blank." })
    cy.get(".go").click()
    cy.contains("dialog.cut .progress", "Ready", { timeout: 10000 })

    cy.contains("button", "Download PDF").click()
    cy.get("@gtag").should("have.been.calledWith", "event", "pdf_download", { file_name: "makeabox-5x3x4in-0.245t.pdf" })
    cy.contains("button", "Download SVG").click()
    cy.get("@gtag").should("have.been.calledWith", "event", "svg_download", { file_name: "makeabox-5x3x4in-0.245t.svg" })
  })

  it("shows the download count in the header, and adds this download to it", () => {
    const count = ($counter) => Number($counter.attr("aria-label").match(/^[\d,]+/)[0].replaceAll(",", ""))
    cy.get(".counter .lcd .group").should("have.length", 3)
    cy.get(".counter .before").should("have.text", "boxes downloaded")
    cy.get(".counter .after").should("have.text", "since 2015")
    cy.get(".counter").then(($counter) => {
      const before = count($counter)
      cy.get(".go").click()
      cy.contains("dialog.cut .progress", "Ready", { timeout: 10000 })
      cy.contains("button", "Download SVG").click()
      cy.get(".counter").should(($now) => expect(count($now)).to.eq(before + 1)).and("have.class", "tick")
      cy.get(".counter .lcd").should("contain", String(before + 1).slice(-3))
    })
  })

  it("keeps the dialog open and says why when the PDF is refused", () => {
    cy.get(".go").click()
    cy.contains("dialog.cut .progress", "Ready", { timeout: 10000 })
    cy.intercept("GET", "/box/download.pdf*", { statusCode: 422, body: "Stroke has to be above zero, or leave it blank." })
    cy.contains("button", "Download PDF").click()
    cy.get("dialog.cut").should("have.attr", "open")
    cy.get("dialog.cut .progress").should("contain", "Stroke has to be above zero")
  })

  it("serves the PDF for the same settings", () => {
    cy.request("/box/download.pdf?box[width]=5&box[height]=3&box[depth]=4&box[thickness]=0.245&box[units]=in").then((response) => {
      expect(response.status).to.eq(200)
      expect(response.headers["content-type"]).to.eq("application/pdf")
      expect(response.headers["content-disposition"]).to.contain("makeabox-5x3x4in-0.245t.pdf")
      expect(response.body.slice(0, 5)).to.eq("%PDF-")
    })
  })

  it("puts the units, the lid and the front first, wide enough for every option", () => {
    // The widest option's text, in the select's own font, plus its padding and arrow.
    // Measured in the app's document: the spec's own document has not loaded the
    // app's web font, so it measures a fallback that is wider on Linux.
    const fits = ($select) => {
      const select = $select[0], page = select.ownerDocument, style = page.defaultView.getComputedStyle(select)
      const probe = page.createElement("span")
      Object.assign(probe.style, { position: "absolute", visibility: "hidden", whiteSpace: "pre", font: style.font, fontStretch: style.fontStretch })
      page.body.append(probe)
      const widest = Math.max(...[...select.options].map((option) => {
        probe.textContent = option.textContent
        return probe.getBoundingClientRect().width
      }))
      probe.remove()
      expect(select.getBoundingClientRect().width, select.options[0].textContent).to.be.at.least(widest + parseFloat(style.paddingLeft) + 16)
    }
    for (const width of [1440, 1000]) {
      cy.viewport(width, 900)
      cy.get(".side").then(($side) => cy.get(".field[data-key='width']").should(($width) => {
        expect($side[0].getBoundingClientRect().right).to.be.at.most($width[0].getBoundingClientRect().left + 1)
      }))
      cy.get(".side select").each(($select) => cy.wrap($select).should(fits))
      cy.get("body").should(($body) => expect($body[0].scrollWidth).to.be.at.most(width))
    }
    cy.viewport(1440, 900)
    cy.screenshot("choices-first", { capture: "viewport" })
  })

  it("lines the choices up beside the units pill when they sit above the measurements", () => {
    const middle = (el) => { const box = el.getBoundingClientRect(); return Math.round(box.top + box.height / 2) }
    cy.viewport(800, 900)
    cy.get(".side .seg").then(($seg) => {
      cy.get(".side select").each(($select) => expect(Math.abs(middle($select[0]) - middle($seg[0]))).to.be.at.most(4))
    })
    cy.get(".side").then(($side) => cy.get("#box_width").should(($width) => {
      expect($side[0].getBoundingClientRect().bottom).to.be.at.most($width[0].getBoundingClientRect().top)
    }))
    cy.get(".side").scrollIntoView()
    cy.screenshot("choices-tablet", { capture: "viewport" })

    cy.viewport(390, 844)
    cy.get("body").should(($body) => expect($body[0].scrollWidth).to.be.at.most(390))
    cy.get(".side").scrollIntoView()
    cy.screenshot("choices-phone", { capture: "viewport" })
  })

  it("changes a number by dragging its label right or up, and back left or down", () => {
    const drag = (moves) => {
      cy.get('label[for="box_width"]').then(($label) => {
        const { left, top } = $label[0].getBoundingClientRect(), start = { clientX: left + 10, clientY: top + 5, pointerId: 1 }
        cy.wrap($label).trigger("pointerdown", { ...start, button: 0 })
        for (const [dx, dy] of moves) cy.wrap($label).trigger("pointermove", { clientX: start.clientX + dx, clientY: start.clientY + dy, pointerId: 1 })
        cy.wrap($label).trigger("pointerup", { pointerId: 1 })
      })
    }
    cy.get('label[for="box_width"] i').should("have.text", "drag, or ↑↓ keys")
    drag([[24, 0]]) // four steps of 0.25 in to the right
    field("width").should("have.value", "6")
    drag([[0, -24]]) // and four more up
    field("width").should("have.value", "7")
    drag([[0, 48]]) // eight down
    field("width").should("have.value", "5")
  })

  it("previews and cuts a box whose front slopes back", () => {
    const shape = () => cy.get('[data-generator-target="shape"]')
    field("lid").select("back")
    cy.get(".sloped").should("not.be.visible")
    field("slope").should("be.disabled")

    shape().select("sloped")
    cy.get(".sloped").should("be.visible")
    field("slope").should("have.value", "45")
    field("front_height").should("have.value", "1.2")
    field("lid").should("have.value", "full").find('option[value="back"]').should("be.disabled")
    cy.get(".stage svg polygon.tilted").should("have.length", 1)
    cy.get(".stage svg .dim text").should("contain", "45°")

    field("slope").clear().type("20")
    cy.get(".hint").should("contain", "deeper than the box")
      .and("have.css", "background-color", "rgb(208, 0, 0)")
      .and("have.css", "color", "rgb(255, 255, 255)")
      .and("have.css", "font-weight", "700")
    cy.screenshot("hint", { capture: "viewport" })
    cy.get(".go").should("be.disabled")
    field("slope").clear().type("60")
    cy.get(".hint").should("be.empty")

    cy.get(".go").click()
    cy.contains("dialog.cut dd", "1.2 in, sloping back at 60°")
    cy.contains("dialog.cut .progress", "Ready", { timeout: 10000 })
    cy.screenshot("sloped", { capture: "viewport" })
    cy.get("dialog.cut button.x").click()

    // An upright box sends no slope at all, though the slope fields still hold their numbers.
    shape().select("upright")
    cy.get(".stage svg polygon.tilted").should("not.exist")
    field("slope").should("have.value", "60").and("be.disabled")
    cy.intercept("GET", "/box/stream*").as("upright")
    cy.get(".go").click()
    cy.wait("@upright").its("request.url").should((url) => {
      const params = new URL(url).searchParams
      expect(params.get("box[width]")).to.eq("5")
      expect([params.has("box[slope]"), params.has("box[front_height]")]).to.deep.eq([false, false])
    })
    cy.contains("dialog.cut .progress", "Ready", { timeout: 10000 })
    cy.get("dialog.cut button.x").click()

    // A sloped box's file name carries its angle.
    cy.request(`/box/download.svg?box[width]=5&box[height]=3&box[depth]=4&box[thickness]=0.245&box[slope]=60&box[front_height]=1.2`)
      .its("headers.content-disposition").should("contain", "makeabox-5x3x4in-0.245t-60deg.svg")
  })

  it("lays the slope fields out on a phone", () => {
    cy.viewport(390, 844)
    cy.get('[data-generator-target="shape"]').select("sloped")
    const top = (name) => field(name).then(($input) => Math.round($input[0].getBoundingClientRect().top))
    // Thickness, slope, front height and notch share a row, and Generate comes after them.
    top("slope").then((row) => {
      for (const name of ["thickness", "front_height", "notch"]) top(name).should("eq", row)
      cy.get(".go").should(($go) => expect($go[0].getBoundingClientRect().top).to.be.greaterThan(row))
    })
    cy.get(".stage svg polygon.tilted").should("have.length", 1)
    cy.get("body").should(($body) => expect($body[0].scrollWidth).to.be.at.most(390))
    field("front_height").clear().type("3")
    cy.get(".hint").should("have.text", "Front height has to be lower than the height of the box.").and("be.visible")
    cy.get("body").should(($body) => expect($body[0].scrollWidth).to.be.at.most(390))
    cy.get(".hint").scrollIntoView()
    cy.screenshot("phone-hint", { capture: "viewport" })
    field("front_height").clear().type("1.2")
    cy.get(".sloped").scrollIntoView()
    cy.screenshot("phone-sloped", { capture: "viewport" })
  })

  it("shortens the heading on a phone", () => {
    cy.get(".hero h1").should("contain.text", "Fully symmetric enclosure boxes")
    cy.get(".hero h1 .short").should("not.be.visible")
    cy.viewport(390, 844)
    cy.get(".hero h1 .short").should("be.visible").and("have.text", "Design your box")
    cy.get(".hero h1 .long").should("not.be.visible")
  })

  it("stacks the form on a phone", () => {
    cy.viewport(390, 844)
    cy.get(".go").should("be.visible")
    // Three sides share a row; thickness and the notch drop to the next one.
    const top = (name) => field(name).then(($input) => Math.round($input[0].getBoundingClientRect().top))
    top("width").then((first) => {
      top("depth").should("eq", first)
      top("thickness").should("be.greaterThan", first)
      top("notch").should("be.greaterThan", first)
    })
    cy.get("body").should(($body) => expect($body[0].scrollWidth).to.be.at.most(390))
    // A slim Generate bar sits under the controls.
    cy.get(".go").then(($go) => cy.get("#box_notch").should(($notch) => expect($go[0].getBoundingClientRect().top).to.be.greaterThan($notch[0].getBoundingClientRect().bottom)))
    cy.get(".go small").should("not.be.visible")
    cy.screenshot("phone", { capture: "viewport" })
  })

  it("folds the nav into a hamburger menu on a phone, with every link in it", () => {
    cy.viewport(390, 844)
    cy.get(".site-header nav").should("not.be.visible")
    cy.get(".burger").should("have.attr", "aria-expanded", "false").click()
    cy.get(".burger").should("have.attr", "aria-expanded", "true")
    for (const name of ["How the sides join", "Discussion", "GitHub", "Donate"]) cy.contains(".site-header nav a", name).should("be.visible")
    cy.screenshot("phone-menu", { capture: "viewport" })

    cy.contains(".site-header nav a", "Donate").click()
    cy.get(".site-header nav").should("not.be.visible")
    cy.get("dialog#support").should("have.class", "up")

    cy.get(".burger").click()
    cy.get("body").type("{esc}")
    cy.get(".site-header nav").should("not.be.visible")
    cy.get(".burger").click()
    cy.get(".bench").click("topLeft", { force: true })
    cy.get(".site-header nav").should("not.be.visible")
  })

  it("keeps the nav in the header on a wide screen", () => {
    cy.get(".burger").should("not.be.visible")
    cy.contains(".site-header nav a", "Donate").should("be.visible")
  })
})
