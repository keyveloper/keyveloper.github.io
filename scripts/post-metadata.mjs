import archive from "../content/naver-metadata.json" with {type:"json"};
import {cleanTags} from "../src/site.mjs";

// Pre-tag imports used "Naver Blog" as a placeholder. Once edited the
// front matter wins, including an intentionally empty tag list.
export function postMetadata(data) {
  const saved = data.sourcePlatform === "naver-blog" ? archive[data.sourceId] : undefined;
  const tags = data.tags || [];
  const imported = tags.includes("Naver Blog") ? saved?.tags || [] : [];
  const coverImage = data.coverImage || saved?.coverImage;
  return {...data, tags:cleanTags([...tags,...imported]), ...(coverImage ? {coverImage} : {})};
}
