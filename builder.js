(() => {
  "use strict";

  const prefix = "tortinkafe:request:v1:";
  const flavours = {
    velvet: "Красный бархат",
    snickers: "Сникерс",
    plombir: "Пломбир",
  };
  const occasions = ["День рождения", "Свадьба", "Другой повод"];
  const statuses = ["Новая", "В работе", "Согласована"];
  const dateFormat = new Intl.DateTimeFormat("ru-RU", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const weightFormat = new Intl.NumberFormat("ru-RU", {
    maximumFractionDigits: 1,
    minimumFractionDigits: 1,
  });
  const arrow =
    '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 12h15m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function minimumDate(occasion) {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-GB", {
        timeZone: "Europe/Moscow",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      })
        .formatToParts(new Date())
        .map((part) => [part.type, part.value]),
    );
    const date = new Date(
      Date.UTC(
        +parts.year,
        +parts.month - 1,
        +parts.day + (occasion === "Свадьба" ? 10 : 5),
      ),
    );
    return date.toISOString().slice(0, 10);
  }
  const formatDate = (value) =>
    dateFormat.format(new Date(value + "T12:00:00Z")).replace(/\s+г\.$/u, "");
  const estimatedWeight = (count) =>
    weightFormat.format(Math.max(0.1, Math.round(count * 0.15 * 10) / 10)) +
    " кг";
  function validRequest(r) {
    return (
      r &&
      typeof r.id === "string" &&
      /^[a-z0-9-]{5,48}$/i.test(r.id) &&
      occasions.includes(r.occasion) &&
      Object.hasOwn(flavours, r.flavour) &&
      /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
      Number.isFinite(Date.parse(r.date + "T12:00:00Z")) &&
      Number.isInteger(r.guests) &&
      r.guests > 0 &&
      statuses.includes(r.status) &&
      typeof r.notes === "string" &&
      typeof r.created === "number" &&
      Number.isFinite(r.created) &&
      (r.photo === null ||
        (typeof r.photo === "string" &&
          /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(r.photo)))
    );
  }
  function mountBuilder(root) {
    root.innerHTML = `
      <div class="cb-layout">
        <form class="cb-form">
          <div class="cb-progress" aria-label="Этапы заявки">
            <span data-chip="0" aria-current="step">1. Праздник</span><i aria-hidden="true"></i><span data-chip="1">2. Детали торта</span>
          </div>
          <section data-page="0" aria-label="Праздник">
            <fieldset class="cb-field"><legend>Какой повод?</legend><div class="cb-choices">${occasions.map((v, i) => '<label><input type="radio" name="occasion" value="' + v + '" ' + (!i ? "checked" : "") + "><span>" + v + "</span></label>").join("")}</div></fieldset>
            <div class="cb-pair">
              <label class="cb-field" for="cb-date"><span>Дата праздника</span><span class="cb-date-wrap" data-empty><input id="cb-date" name="date" type="date" max="9999-12-31" required aria-describedby="cb-timing"><span class="cb-date-prompt" aria-hidden="true">Выберите дату</span></span></label>
              <label class="cb-field" for="cb-guests"><span>Гостей</span><input id="cb-guests" name="guests" type="number" min="1" step="1" inputmode="numeric" value="10" required></label>
            </div>
            <p class="cb-fine" id="cb-timing"></p>
            <button class="cb-primary" id="cb-next" type="button">Выбрать детали ${arrow}</button>
          </section>
          <section data-page="1" hidden aria-label="Детали торта">
            <fieldset class="cb-field" id="cb-flavours"><legend>Начинка</legend><div class="cb-choices">${Object.entries(
              flavours,
            )
              .map(
                ([key, label], i) =>
                  '<label><input type="radio" name="flavour" value="' +
                  key +
                  '" ' +
                  (!i ? "checked" : "") +
                  "><span>" +
                  label +
                  "</span></label>",
              )
              .join("")}</div></fieldset>
            <label class="cb-field" for="cb-notes"><span>Пожелания к оформлению <small>по желанию</small></span><textarea id="cb-notes" name="notes" rows="3" maxlength="900" placeholder="Оттенки, надпись на торте, любимые детали…"></textarea></label>
            <div class="cb-attachment"><label class="cb-file"><input id="cb-file" type="file" accept="image/jpeg,image/png,image/webp"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m8 13 6-6a2 2 0 0 1 3 3l-7 7a4 4 0 0 1-6-6l8-8" stroke-linecap="round" transform="translate(2 2)"/></svg><span>Приложить фото</span></label><button type="button" class="cb-text" id="cb-remove" hidden>Убрать фото</button></div>
            <p class="cb-fine" id="cb-file-info" role="status">Для примера оформления. JPG, PNG или WebP, до 10 МБ.</p>
            <div class="cb-actions"><button class="cb-primary" id="cb-submit" type="submit">Сохранить демозаявку ${arrow}</button><button id="cb-back" class="cb-text" type="button">Назад</button></div>
          </section>
          <p class="cb-error" role="alert" id="cb-error"></p>
        </form>
        <aside class="cb-receipt" aria-label="Параметры заявки">
          <h3>Ваш торт</h3>
          <dl><div><dt>Повод</dt><dd data-summary="occasion"></dd></div><div><dt>К празднику</dt><dd data-summary="date"></dd></div><div><dt>Начинка</dt><dd data-summary="flavour"></dd></div><div><dt>Гости</dt><dd data-summary="guests"></dd></div><div><dt>Вес, ориентир</dt><dd data-summary="weight"></dd></div></dl>
          <p class="cb-fine">Для примера считаем по 150 г на гостя. Вес и стоимость уточняет кондитер.</p>
          <p class="cb-local">Демозаявка сохранится в этом браузере. Кондитерская её не получит.</p>
        </aside>
      </div>
      <section class="cb-success" hidden aria-label="Заявка сохранена">
        <h3 tabindex="-1">Заявка собрана.</h3><p id="cb-success-text"></p>
        <div class="cb-actions"><a id="cb-owner-link" class="cb-primary" href="owner.html">Посмотреть в кабинете ${arrow}</a><button class="cb-text" id="cb-another" type="button">Собрать ещё один торт</button></div>
      </section>`;
    const $ = (sel) => root.querySelector(sel);
    const form = $(".cb-form"),
      date = $("#cb-date"),
      guests = $("#cb-guests"),
      notes = $("#cb-notes"),
      file = $("#cb-file");
    const error = $("#cb-error"),
      submit = $("#cb-submit"),
      fileInfo = $("#cb-file-info");
    let page = 0,
      photo = null,
      photoRevision = 0,
      preparing = false,
      saved = false;
    function value(name) {
      return form.elements.namedItem(name).value;
    }
    function update() {
      date.min = minimumDate(value("occasion"));
      date.parentElement.toggleAttribute("data-empty", !date.value);
      const lead =
        value("occasion") === "Свадьба"
          ? "Свадебный торт — минимум за 10 дней."
          : "Индивидуальный торт — минимум за 5 дней.";
      $("#cb-timing").textContent =
        lead + " Ближайшая дата для заявки — " + formatDate(date.min) + ".";
      date.setCustomValidity(
        date.value && date.value < date.min
          ? "Выберите " + formatDate(date.min) + " или более позднюю дату."
          : "",
      );
      const count = guests.valueAsNumber;
      const summary = {
        occasion: value("occasion"),
        date: /^\d{4}-\d{2}-\d{2}$/.test(date.value)
          ? formatDate(date.value)
          : "Выберите дату",
        flavour: flavours[value("flavour")],
        guests:
          Number.isSafeInteger(count) && count > 0
            ? String(count)
            : "Укажите число",
        weight:
          Number.isSafeInteger(count) && count > 0
            ? "≈ " + estimatedWeight(count)
            : "—",
      };
      for (const [key, text] of Object.entries(summary))
        $('[data-summary="' + key + '"]').textContent = text;
    }
    function go(step, focus) {
      page = step;
      root
        .querySelectorAll("[data-page]")
        .forEach((el, i) => (el.hidden = i !== step));
      root
        .querySelectorAll("[data-chip]")
        .forEach((el, i) =>
          i === step
            ? el.setAttribute("aria-current", "step")
            : el.removeAttribute("aria-current"),
        );
      if (focus) $('[data-page="' + step + '"] input:checked').focus();
      error.textContent = "";
    }
    function firstValid() {
      update();
      for (const el of [date, guests])
        if (
          !el.validity.valid ||
          (el === guests && !Number.isSafeInteger(el.valueAsNumber))
        ) {
          go(0, false);
          error.textContent =
            el === date
              ? date.value
                ? "Для выбранного повода доступна дата с " +
                  formatDate(date.min) +
                  "."
                : "Выберите дату праздника."
              : "Укажите целое число гостей от одного.";
          el.focus();
          el.reportValidity();
          return false;
        }
      return true;
    }
    function resetPhoto() {
      photoRevision++;
      photo = null;
      preparing = false;
      file.value = "";
      submit.disabled = false;
      $("#cb-remove").hidden = true;
      fileInfo.textContent =
        "Для примера оформления. JPG, PNG или WebP, до 10 МБ.";
    }
    file.addEventListener("change", async () => {
      const picked = file.files[0];
      if (!picked) return;
      const rev = ++photoRevision;
      photo = null;
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(picked.type) ||
        picked.size > 10 * 1024 * 1024
      ) {
        resetPhoto();
        fileInfo.textContent =
          "Выберите изображение JPG, PNG или WebP размером до 10 МБ.";
        return;
      }
      preparing = true;
      submit.disabled = true;
      $("#cb-remove").hidden = false;
      fileInfo.textContent = "Готовим фото…";
      const objectURL = URL.createObjectURL(picked);
      try {
        const img = new Image();
        img.src = objectURL;
        await img.decode();
        if (rev !== photoRevision) return;
        const scale = Math.min(1, 600 / Math.max(img.width, img.height)),
          canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        photo = canvas.toDataURL("image/jpeg", 0.72);
        fileInfo.textContent = "Фото добавлено к заявке.";
      } catch {
        if (rev === photoRevision) {
          resetPhoto();
          fileInfo.textContent =
            "Не удалось открыть изображение. Выберите другое фото.";
        }
      } finally {
        URL.revokeObjectURL(objectURL);
        if (rev === photoRevision) {
          preparing = false;
          submit.disabled = false;
        }
      }
    });
    $("#cb-remove").addEventListener("click", resetPhoto);
    date.addEventListener("keydown", (event) => {
      if (event.key !== "Tab" && !event.metaKey && !event.ctrlKey)
        date.parentElement.setAttribute("data-keyboard", "");
    });
    date.addEventListener("blur", () =>
      date.parentElement.removeAttribute("data-keyboard"),
    );
    date.addEventListener("click", (event) => {
      if (!event.detail) return;
      date.parentElement.removeAttribute("data-keyboard");
      if (typeof date.showPicker === "function") {
        try {
          date.showPicker();
        } catch {
          /* Native input handling remains available. */
        }
      }
    });
    form.addEventListener("input", () => {
      error.textContent = "";
      update();
    });
    form.addEventListener("change", update);
    $("#cb-next").addEventListener("click", () => {
      if (firstValid()) go(1, true);
    });
    $("#cb-back").addEventListener("click", () => go(0, true));
    form.noValidate = true;
    function resetForm(focus) {
      saved = false;
      form.reset();
      resetPhoto();
      go(0, false);
      update();
      $(".cb-success").hidden = true;
      $(".cb-layout").hidden = false;
      if (focus) $('[name="occasion"]:checked').focus();
    }
    $("#cb-another").addEventListener("click", () => resetForm(true));
    document.addEventListener("click", (event) => {
      const pick = event.target.closest("[data-flavour]");
      if (!pick || !Object.hasOwn(flavours, pick.dataset.flavour)) return;
      if (saved) resetForm(false);
      form.elements.namedItem("flavour").value = pick.dataset.flavour;
      update();
    });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (saved || preparing) return;
      if (!firstValid()) return;
      if (page === 0) {
        go(1, true);
        return;
      }
      const id =
        typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
      const record = {
        id,
        created: Date.now(),
        occasion: value("occasion"),
        date: date.value,
        guests: guests.valueAsNumber,
        flavour: value("flavour"),
        notes: notes.value.trim(),
        photo,
        status: statuses[0],
      };
      try {
        localStorage.setItem(prefix + id, JSON.stringify(record));
      } catch {
        error.textContent = photo
          ? "Заявка не сохранилась. Попробуйте убрать фото или разрешить хранение данных для этой страницы."
          : "Заявка не сохранилась. Разрешите хранение данных для этой страницы и повторите.";
        return;
      }
      saved = true;
      $("#cb-success-text").textContent =
        "В деможурнале появился торт «" +
        flavours[record.flavour] +
        "» к " +
        formatDate(record.date) +
        ". Заявка доступна в этом браузере.";
      $("#cb-owner-link").href = "owner.html#" + encodeURIComponent(id);
      $(".cb-layout").hidden = true;
      $(".cb-success").hidden = false;
      $(".cb-success h3").focus();
    });
    update();
  }

  function mountOwner(root) {
    const summary = document.querySelector("#owner-summary"),
      message = document.querySelector("#owner-message");
    function node(tag, text, cls) {
      const e = document.createElement(tag);
      if (text) e.textContent = text;
      if (cls) e.className = cls;
      return e;
    }
    function readAll() {
      const result = [];
      let damaged = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key || !key.startsWith(prefix)) continue;
        try {
          const r = JSON.parse(localStorage.getItem(key));
          if (validRequest(r) && key === prefix + r.id) result.push(r);
          else damaged++;
        } catch {
          damaged++;
        }
      }
      return {
        rows: result.sort(
          (a, b) => b.created - a.created || b.id.localeCompare(a.id),
        ),
        damaged,
      };
    }
    function render() {
      let records;
      try {
        records = readAll();
      } catch {
        root.replaceChildren();
        summary.textContent = "Журнал недоступен";
        message.textContent =
          "Разрешите браузеру хранить данные для этого сайта и обновите страницу.";
        return;
      }
      const { rows, damaged } = records;
      summary.textContent = rows.length
        ? "Заявок в этом браузере: " + rows.length
        : "Пока нет заявок";
      message.textContent = damaged
        ? "Некоторые записи не удалось прочитать. Доступные заявки показаны ниже."
        : "";
      if (!rows.length) {
        const empty = node("div", null, "owner-empty");
        empty.append(
          node(
            "p",
            "Соберите первый торт. Здесь появятся дата, начинка, число гостей и пожелания к оформлению.",
          ),
        );
        const link = node("a", "Собрать торт", "cb-primary");
        link.href = "./#order";
        empty.append(link);
        root.replaceChildren(empty);
        return;
      }
      const fragment = document.createDocumentFragment();
      for (const r of rows) {
        const item = node("article", null, "owner-item");
        item.id = r.id;
        const main = node("div", null, "owner-body");
        const title = node("h2", flavours[r.flavour]);
        main.append(node("p", r.occasion, "owner-occasion"), title);
        const facts = node("dl", null, "owner-facts");
        for (const [label, text] of [
          ["Дата праздника", formatDate(r.date)],
          ["Гости", String(r.guests)],
          ["Вес, ориентир", "≈ " + estimatedWeight(r.guests)],
        ]) {
          const group = node("div");
          group.append(node("dt", label), node("dd", text));
          facts.append(group);
        }
        main.append(facts);
        if (r.notes) {
          main.append(
            node("h3", "Пожелания"),
            node("p", r.notes, "owner-notes"),
          );
        }
        if (r.photo) {
          const pic = node("img");
          pic.src = r.photo;
          pic.alt = "Пример оформления из заявки";
          pic.className = "owner-photo";
          main.append(pic);
        }
        const control = node("div", null, "owner-control"),
          label = node("label", "Статус заявки"),
          select = node("select");
        select.id = "status-" + r.id;
        label.htmlFor = select.id;
        for (const status of statuses) {
          const opt = node("option", status);
          opt.value = status;
          opt.selected = status === r.status;
          select.append(opt);
        }
        select.addEventListener("change", () => {
          try {
            const latest = JSON.parse(localStorage.getItem(prefix + r.id));
            if (!validRequest(latest)) throw Error();
            latest.status = select.value;
            localStorage.setItem(prefix + r.id, JSON.stringify(latest));
            r.status = latest.status;
            message.textContent = "Статус сохранён.";
          } catch {
            select.value = r.status;
            message.textContent =
              "Изменение не сохранилось. Обновите страницу и повторите.";
          }
        });
        control.append(label, select);
        item.append(main, control);
        fragment.append(item);
      }
      root.replaceChildren(fragment);
    }
    render();
    window.addEventListener("storage", (e) => {
      if (!e.key || e.key.startsWith(prefix)) render();
    });
  }

  const customer = document.getElementById("cake-builder"),
    owner = document.getElementById("owner-orders");
  if (customer) mountBuilder(customer);
  if (owner) mountOwner(owner);
})();
