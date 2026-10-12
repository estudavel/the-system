import manifest from './refuge-assets.json' with {type:'json'};

export const refugeAssets=manifest;
export type RefugeAsset=keyof typeof manifest;
