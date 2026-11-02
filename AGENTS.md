# Release workflow for The System

User instruction: implement and publish changes to the existing Sites project first so the owner can review them. Always ask the owner before writing, pushing, merging, or updating the external GitHub repository estudavel/the-system. Previous blanket authorization to mirror code no longer applies. Read-only GitHub inspection is allowed. A Sites source push to git.chatgpt-team.site is part of the authorized Sites publication, not a GitHub update.

This Sites address is the owner's laboratory. Keep its fictional showcase data and lab-only routing in the Sites source. When the owner later authorizes a GitHub update, transfer only reviewed product code and required schema migrations to estudavel/the-system; exclude laboratory fixtures, sample study records, and lab-only routing. Review the exact GitHub diff before pushing. Do not assume the entire Sites commit should be mirrored.

Preserve existing account data. New accounts must have no preloaded academic catalog or banking subjects. Never invoke applyNotionCatalog automatically on login, restore, or reset.

For every UI change, verify mobile and desktop layouts. Include narrow phone widths (320–390px), desktop, long text and dialogs. If browser infrastructure is unavailable, report the visual verification limitation explicitly; do not claim browser or device tests passed.

## Release notes required for future deliveries

For every accepted delivery that adds a feature, improves behavior, or fixes a bug, update `lib/system/product-releases.ts` and its Novidades da versão page in the same delivery before reporting completion. Keep the entry concise, group implemented changes into Novidades/Melhorias/Correções, use a verified date and the appropriate product version, and preserve earlier entries. Reuse the current version while the same delivery is under review; do not create versions for repeated tests or documentation-only workflow changes. Internal identifiers have three parts; use `formatProductVersion` for labels, omitting only a final zero patch.

Release notes must describe what is implemented in the target environment. Keep laboratory-only changes out of the GitHub product history until they are transferred. This standing changelog rule does not authorize future external GitHub pushes: the separate delivery authorization above still applies.


## Browser titles by environment

User instruction of 2026-11-02: the product served from this GitHub repository must keep the browser title `The System`, without a release number. Only the Sites laboratory keeps a numbered title such as `The System — 2.2.1`. Preserve release numbers in Novidades, Configurações and existing version links. When porting `lib/system/product-releases.ts` from the laboratory, preserve this environment-specific `productTitle` instead of copying the numbered laboratory title. Keep descriptive standalone page titles such as `Privacidade e segurança | The System`.
