import { doc, getDoc } from "firebase/firestore/lite";
import { litePublicDb } from "../firebase";
import { canonicalPublicJson } from "../../../../packages/contracts/src/dsa-public";
import {
  dsaPublicationPointer,
  parseDsaMetadata,
  parseDsaPair,
  parseDsaPublication,
  sameDsaBinding,
} from "../../../../packages/domain/src/studio-dsa";
import type { EditorialManifest } from "./dsa-publishing-manifest";
/** Current pointer AND exact public locale metadata, not historical artifact identity alone. */
export async function verifyEditorialPublicPair(
  manifest: EditorialManifest,
  slug: string,
) {
  const records = manifest.records.filter((r) => r.input.slug === slug);
  if (records.length !== 2) throw Error("PUBLIC_PAIR_MANIFEST_MISMATCH");
  const pointerDoc = await getDoc(doc(litePublicDb, "publicDsaBindings", slug));
  const pointer = parseDsaMetadata(dsaPublicationPointer, pointerDoc.data());
  const basePromotion = manifest.actions.find(
    (a) => a.command.id === records[0]!.id && a.command.action === "publish",
  )?.command.expectedPromotionRevision;
  if (
    basePromotion === undefined ||
    pointer.promotionRevision !== basePromotion + 1
  )
    throw Error("PUBLIC_PROMOTION_CHANGED");
  if (!sameDsaBinding(pointer.binding, records[0]!.input.binding))
    throw Error("PUBLIC_POINTER_MISMATCH");
  const pairDoc = await getDoc(
    doc(litePublicDb, "publicDsaBindings", pointer.pairKey),
  );
  const pair = parseDsaPair(pairDoc.data(), pointer.pairKey);
  if (!sameDsaBinding(pair.binding, pointer.binding))
    throw Error("PUBLIC_PAIR_BINDING_MISMATCH");
  for (const record of records) {
    const versionKey = pair.versions[record.input.locale];
    const [version, alias] = await Promise.all([
      getDoc(doc(litePublicDb, "publicStudioVersions", versionKey)),
      getDoc(
        doc(
          litePublicDb,
          "publicStudioContent",
          `challenge--${slug}--${record.input.locale}`,
        ),
      ),
    ]);
    for (const raw of [version.data(), alias.data()]) {
      const publication = parseDsaPublication(raw, versionKey);
      if (
        publication.id !== record.id ||
        publication.revision !== 4 ||
        canonicalPublicJson(publication.input) !==
          canonicalPublicJson(record.input) ||
        canonicalPublicJson(publication.dependencies.map((d) => d.key)) !==
          canonicalPublicJson(
            manifest.actions.find(
              (a) =>
                a.command.id === record.id && a.command.action === "approve",
            )?.command.expectedDependencyKeys ?? [],
          )
      )
        throw Error("PUBLIC_LOCALE_METADATA_MISMATCH");
    }
  }
  const currentDoc = await getDoc(doc(litePublicDb, "publicDsaBindings", slug));
  if (
    canonicalPublicJson(currentDoc.data()) !==
    canonicalPublicJson(pointerDoc.data())
  )
    throw Error("PUBLIC_POINTER_CHANGED");
  return pointer;
}
