// Auto-generated code. Do not edit.
namespace EngineTiles {
    //% fixedInstance jres blockIdentity=images._tile
    export const transparency16 = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const tile11 = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const tile15 = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const tile16 = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const tile18 = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const tile17 = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const tile19 = image.ofBuffer(hex``);
    //% fixedInstance jres blockIdentity=images._tile
    export const tile20 = image.ofBuffer(hex``);

    helpers._registerFactory("tile", function(name: string) {
        switch(helpers.stringTrim(name)) {
            case "transparency16":return transparency16;
            case "Spike":
            case "tile11":return tile11;
            case "Spawn":
            case "tile15":return tile15;
            case "Reverse":
            case "tile16":return tile16;
            case "PlatformSpawn":
            case "tile18":return tile18;
            case "SemiSolid":
            case "tile17":return tile17;
            case "Button":
            case "tile19":return tile19;
            case "ButtonPressed":
            case "tile20":return tile20;
        }
        return null;
    })

}
// Auto-generated code. Do not edit.
