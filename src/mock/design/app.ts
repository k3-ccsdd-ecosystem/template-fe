import { appOption } from "./catalog.ts";
import { defaults, productSources } from "./sources.ts";
import { applyRootCss } from "./vars.ts";

/** 製品の画面に当てる見た目: 採用したデザイントークン（無ければ雛形の既定） */
export const appDesign = appOption(productSources, defaults);

applyRootCss(appDesign);
