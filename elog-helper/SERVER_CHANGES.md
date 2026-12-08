# Server changes needed for other specialties

The app (this folder) is ready. These changes are for the server code (`/api/...`), which is not in this repo.

## 1. Send the form's dropdowns and extra fields with the competency list

When `/api/login-test` is called with `wantTree: true`, the server already reads the trainee's
"Add New" form and returns `tree.training` and `tree.rotational`. Add a `form` object to `tree`,
read from the same page:

```json
"tree": {
  "training":   { "groups": [...], "programs": [...] },
  "rotational": { "groups": [...] },
  "form": {
    "form_types": [["1", "(A) Operations / Procedures"], ["6", "(F) Miscellaneous"]],
    "levels":     [["1", "Observer"], ["2", "Assistant"], ["5", "Performed independently"]],
    "outcomes":   [["8", "Discharged"], ["5", "Death of the patient"]],
    "default_form_type": "1",
    "extra_fields": [
      { "name": "surgery_type", "label": "Elective / Emergency", "type": "select", "required": true,
        "options": [["E", "Elective"], ["M", "Emergency"]] },
      { "name": "anaesthesia", "label": "Anaesthesia type", "type": "text", "required": false }
    ]
  }
}
```

- **form_types, levels, outcomes**: the `<option>` value and text of the `form_type`, `level_id` and `outcome_id` selects.
  If one is missing, the app keeps its built-in list.
- **extra_fields**: every other input, select or textarea on the form. The app already fills these
  itself and ignores them if they are sent: `form_type, entry_for_prog_id, hospt_reg_no, date_of_admission,
  pt_gender, pt_age, pt_age_type, pt_diagnosis, brief_desc, under_sup_name, level_id, outcome_id, std_post,
  alt_procedure, com_id[], com_detail_id[], rot_id[], rot_detail_id[]`. Leave out hidden fields such as tokens.
  - `type`: `select`, `text`, `textarea`, `number` or `date` (dates come back as DD-MM-YYYY).
  - `required`: the field's `required` attribute, or whatever CPSP marks as required (e.g. a `*` in the label).
- Save `form` in the shared per-specialty library (`/api/specialty`) as well, so a new trainee gets it before
  their first Test login.

## 2. Post the extra fields to CPSP

Each entry sent to the submit and queue endpoints now carries `extra`, e.g.
`{ "surgery_type": "M", "anaesthesia": "Spinal" }`. Add each pair to the form body posted to CPSP,
next to the standard fields. Entries made before the form was read have no `extra`.

**Safety rule:** if CPSP rejects an entry because a field is missing, return that message as the error, so the
trainee sees it on the entry. Do not retry it silently.

## 3. Pass the specialty to the AI prompt

`apiPrompt()` in `prompt.js` now takes a `spec` option and opens with
"a postgraduate *Surgery* resident" instead of always "medicine". In `/api/extract`, pass the specialty the
app already sends in `_m.spec`:

```js
apiPrompt(prog, notes, { kind, rot, tap, tapText, compList, spec: body._m?.spec || "" })
```

## 4. Deploy

Bump `APP_VERSION` in `app.js`, the `?v=` numbers in `index.html`, and the cache version in `sw.js`, so
installed phones pick up the new files.
