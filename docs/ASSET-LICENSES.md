# Asset licences

Every third-party asset used in the repo, with its source, licence and use.
Attribution texts that ship with the files are in docs/assets/models/man-11/LICENSE.txt
and docs/assets/models/man-11/LICENSE-CC0.txt.

| Name | Source | Licence | Use |
| --- | --- | --- | --- |
| MakeHuman base mesh hm08 (base.obj) | MakeHuman project, github.com/makehumancommunity/makehuman, data/3dobjs | CC0 1.0 (released as CC0 in September 2020, per the MakeHuman asset licence text) | Body shape of piece man-photoreal-fullbody-11, converted to binary parts in docs/assets/models/man-11/ |
| Macro target asian-male-young | MakeHuman, data/targets/macrodetails | CC0 1.0 (MakeHuman assets) | Applied to the base mesh as a young adult male shape. This is a shape setting, not a claim about any person's ethnicity |
| Default skeleton (default.mhskel) | MakeHuman, data/rigs | CC0 1.0 (MakeHuman assets) | 163-bone rig used for the poses and the idle motion |
| Default skin weights (default_weights.mhw) | MakeHuman, data/rigs | CC0 1.0 (MakeHuman assets, file header says license CC0) | Skin weights for the body and the fitted clothes |
| Jacket jacket01 | MakeHuman py3 asset pack (dmaugis/makehuman-py3-assets, branch 1.0.x) | GNU AGPLv3 (file header says so). Not CC0. | REMOVED in batch 13 (licence fix). The files are deleted from docs/ and from the man-11 model. They stay in git history only. |
| T-shirt tshirt_short (tshirt01) | MakeHuman py3 asset pack (dmaugis/makehuman-py3-assets, branch 1.0.x) | GNU AGPLv3 (file header says so). Not CC0. | REMOVED in batch 13 (licence fix). The files are deleted from docs/ and from the man-11 model. They stay in git history only. |
| Jeans jeans01 | MakeHuman py3 asset pack (dmaugis/makehuman-py3-assets, branch 1.0.x) | GNU AGPLv3 (file header says so). Not CC0. | REMOVED in batch 13 (licence fix). The files are deleted from docs/ and from the man-11 model. They stay in git history only. |
| Sneakers shoes02 | MakeHuman py3 asset pack (dmaugis/makehuman-py3-assets, branch 1.0.x) | GNU AGPLv3 (file header says so). Not CC0. | REMOVED in batch 13 (licence fix). The files are deleted from docs/ and from the man-11 model. They stay in git history only. |
| Hair mhair02 | MakeHuman py3 asset pack (dmaugis/makehuman-py3-assets, branch 1.0.x) | GNU AGPLv3 (file header says so). Not CC0. | REMOVED in batch 13 (licence fix). The files are deleted from docs/ and from the man-11 model. They stay in git history only. |
| Eyebrows eyebrow001 | MakeHuman py3 asset pack (dmaugis/makehuman-py3-assets, branch 1.0.x) | GNU AGPLv3 (file header says so). Not CC0. | REMOVED in batch 13 (licence fix). The files are deleted from docs/ and from the man-11 model. They stay in git history only. |
| Batch 12 base body, rig, eyes (man-photoreal-fullbody-12) | MakeHuman base mesh, default.mhskel, default_weights.mhw and macro asian-male-young, as in the rows above | CC0 1.0 only. Batch 12 uses no AGPLv3 parts: its hair, shirt and shorts are generated in code | docs/assets/models/man-12/ (LICENSE.txt) |


Batch 13 licence fix: no AGPLv3 file is in docs/ any more (the py3 pack clothes, hair, eyebrows and the AGPL colour variants of the hair in the hm08 pack were checked file by file). Replacement CC0 parts are listed in the batch 13 section below once they are fitted.

Not used: eye proxy (the MakeHuman eye file was not in the checkout, so the eyes are plain shapes made in code), teeth and eyelashes (not found in the checkout).

No scan, photo or likeness of a real person is used in these assets.

Code and textures written for this repo (the viewer, the piece modules, the iris and skin colours) are original work under the repo's own licence.
