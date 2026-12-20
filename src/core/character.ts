import type { ParsedPoeItem } from "../../lib/poeItemParser";

export type Game = "poe1" | "poe2";
export type EquipmentSlot = "helmet" | "body" | "gloves" | "boots" | "belt" | "amulet" | "ring1" | "ring2" | "weapon1" | "weapon2" | "offhand" | "quiver";
export const EQUIPMENT_SLOTS: {id: EquipmentSlot; label: string}[] = [
  {id:"helmet",label:"Casco"},{id:"body",label:"Armadura"},{id:"gloves",label:"Guantes"},{id:"boots",label:"Botas"},
  {id:"belt",label:"Cinturón"},{id:"amulet",label:"Amuleto"},{id:"ring1",label:"Anillo 1"},{id:"ring2",label:"Anillo 2"},
  {id:"weapon1",label:"Arma principal"},{id:"weapon2",label:"Segunda mano"},{id:"offhand",label:"Escudo / Focus"},{id:"quiver",label:"Carcaj"}
];
export type CharacterProfile = {
  game: Game;
  league: string;
  name: string;
  build: string;
  budget: string;
  currency: string;
  equipment: Record<EquipmentSlot, ParsedPoeItem | null>;
};
export function createCharacter(): CharacterProfile {
  return {game:"poe2",league:"",name:"",build:"",budget:"",currency:"Divine Orb",equipment:{
    helmet:null,body:null,gloves:null,boots:null,belt:null,amulet:null,ring1:null,ring2:null,weapon1:null,weapon2:null,offhand:null,quiver:null
  }};
}
