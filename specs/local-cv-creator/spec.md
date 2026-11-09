# local-cv-creator: specification

## User goal

A job seeker builds their profile and a CV directly on the site, in a layout modelled on the Europass CV, and saves it as a PDF. Everything happens in the browser: the profile is stored locally, and no key, account or server is needed. The same profile later feeds the AI features, and the user decides, section by section and field by field, which values stay private and are replaced by placeholders before anything is sent to an AI provider.

The profile is a JSON document made of sections. "Personal information" is the only mandatory section. "Work experience", "Education and training", "Skills" and "Awards" are optional, and the user can add sections of their own.

Prerequisite: `chat-ui` task T1 (project skeleton) is merged. This feature needs no key, no model and no agent, so it can be built next to `chat-ui` and `agent`.

## Scenarios

- First visit. The user opens the CV page with no stored profile and sees an editor with an empty "Personal information" section and a live preview. They type their name and the preview updates.
- Adding sections and entries. The user adds "Work experience", fills in a first job, adds a second job and moves it above the first with the "move up" button. The preview shows the jobs in the new order.
- Custom section. The user adds a section called "Volunteering", adds two entries and later renames the section. The preview shows it under the new title.
- Persistence. The user closes the tab and returns the next day. The profile is as they left it.
- Saving a PDF. The user presses "Print / Save as PDF", the browser print dialog opens with only the CV visible, and the saved PDF has selectable text and correct Ukrainian letters.
- Marking a field private. The user marks the employer "Microsoft" as private and leaves "Meta" public. The "What the AI sees" panel shows `{company_1}` in the employer field while other fields keep their own values, even if they contain the same text. The exported PDF still shows "Microsoft".
- Marking a section private. The user marks the whole "Awards" section as private. The panel shows one placeholder for that section instead of its entries.
- Backup and move. The user downloads the profile as a JSON file after a warning that it contains their real data. On another browser they import it and the profile appears.
- Bad import. The user imports a file that is not a valid profile. The app shows a clear message and the current profile stays untouched.
- Deleting. The user presses "Delete profile" and confirms. The profile disappears from the browser and the editor is empty again.

## Acceptance criteria

- AC-1: The user can create and edit a profile on the CV page without an OpenRouter key; the page does not ask for one.
- AC-2: "Personal information" is the only mandatory section. Full name is required: until it is filled in, an error is shown and PDF printing is disabled. Email, phone, city and country, links and a short summary are optional.
- AC-3: The optional sections "Work experience", "Education and training", "Skills" and "Awards" can be added and removed. Custom sections with a user-chosen title can be added, renamed and removed. Each section holds entries that can be added, edited, deleted and reordered with "move up" and "move down" buttons.
- AC-4: The profile is saved automatically in the browser and restored after a reload. Corrupted stored data does not crash the page; the user is offered to start a new profile.
- AC-5: A live preview in a Europass-style layout (A4 proportions, section headings, entries with dates and descriptions, in the user's order) updates as the user types. Empty optional sections and empty entries are not shown. User text is shown as plain text, never as HTML.
- AC-6: "Print / Save as PDF" produces an A4 document with selectable text and correct Ukrainian letters, with the editor hidden and entries not split across pages where avoidable. The PDF contains the real values, whatever privacy marks are set.
- AC-7: A whole section or a single field can be marked private. Personal information fields (name, email, phone, address) are private by default. A marked item shows a lock icon and the text "Private", not a color alone, and a change of marks takes effect immediately in the AI view.
- AC-8: The "What the AI sees" panel shows exactly the redacted profile. Only fields marked private are replaced by descriptive placeholders such as `{company_1}`, `{location_1}`, `{start_date_1}` or `{phone_number}`; fields in custom sections include the normalized section name (for example, `{volunteering_location_1}`); a private section becomes one placeholder; the same value always gets the same placeholder in marked fields. Matching text in other fields, including free-text descriptions, remains unchanged.
- AC-9: A restore function puts real values back into a text that contains placeholders. Restoring the redacted profile gives back the original values, and placeholders that are not in the mapping are left untouched.
- AC-10: "Export JSON" downloads a versioned JSON file with the real values, after a warning that it contains private data. "Import JSON" accepts only a valid profile of at most 1 MB, rejects anything else with a clear message, and asks for confirmation before replacing an existing profile.
- AC-11: "Delete profile" removes the profile from browser storage after a confirmation, and the editor resets.
- AC-12: This feature sends no profile data to any server or third party: the CV page calls no API route and loads no third-party scripts, fonts or images.
- AC-13: The page works at 375 px width (editor and preview switch with tabs). Every field has a label, and everything, including reordering and dialogs, can be done with the keyboard.
- AC-14: The UI states that everything stays in this browser, that privacy marks only change what would be sent to an AI and not the exported CV, and that the layout is Europass-style and not an official Europass document.

## Non-goals

- AI-written or AI-tailored CV content, and any use of the profile by the chat or the agent (features `agent`, `tools`, `rag`). This feature only prepares the redacted profile they will use. The `rag` spec already lists the profile as a later source for `search_materials`.
- Matching a profile to a vacancy, mock interviews, quizzes.
- Automatic detection of sensitive values. The user marks them; the only check in scope is the AI view panel.
- Photo upload, date of birth and nationality fields in the first version.
- Several layouts or templates, several CVs per user, CV translation, cover letters.
- Europass logo or branding, and official Europass import or export (XML or other formats).
- Import from LinkedIn, Word export.
- Accounts, server-side storage and cross-device sync. The JSON file is the way to move a profile.

## Action boundaries

- Always: keep the profile in the browser only.
- Always: validate every field and every imported file before using it.
- Always: show privacy marks with an icon and a text label.
- Always: show user text as plain text.
- Ask first: deleting the profile.
- Ask first: importing a file that would replace an existing profile.
- Ask first: exporting JSON, with a warning that the file contains real values including private ones.
- Ask first: the agent is not used in this feature. Later agent tools that write to the profile are `write` tools and wait for the approval card from `agent`.
- Never: send profile data to any server or third party.
- Never: put a value marked private into the AI view.
- Never: load fonts, scripts or images from third-party hosts.
- Never: remove a private mark or change a value without the user doing it.
- Never: log profile contents.

## Open questions

- Skills (including languages) is added as a built-in optional section beyond the original list of work experience, education and awards. Keep it, or leave it to custom sections? Open.
- Personal information: which optional fields exactly? Date of birth, nationality and photo are left out of the first version because they can invite discrimination and are sensitive. Open.
- PDF through the browser print dialog or through a PDF library? Starting with the print dialog because it needs no dependency and handles Ukrainian text. Check page breaks and margins in Chrome and Firefox. Open.
- One profile per browser, or several CV versions? Starting with one. Open.
- Placeholder naming scheme (`{company_1}`, `{phone_number}`, `{section_1}`): who approves it? Proposed owner: guardrails. Open.
- May we imitate the Europass section structure and look? We use the structure only and no logo. Check Europass reuse terms before copying more of the look. Open.
- The same replacement should later also apply to chat and vacancy text. Which feature owns that integration? Open.
- How does the profile become a source for `rag`'s `search_materials`? Proposal: a function that returns the redacted profile as sources (id, title, text), one per section. Open.
- Should "Clear all data" in the chat also remove the profile? Proposal: no. The profile is the user's CV and has its own "Delete profile" button, and the chat's dialog says so. Open.
