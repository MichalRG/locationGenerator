/// <reference path="./png-assets.d.ts" />
import whiteChicken from '../assets/animals/chicken-top-down (1).png' with { loader: 'file' };
import blackChicken from '../assets/animals/chicken-top-down (2).png' with { loader: 'file' };
import goldenChicken from '../assets/animals/chicken-top-down (3).png' with { loader: 'file' };
import brownChicken from '../assets/animals/chicken-top-down.png' with { loader: 'file' };
import cow from '../assets/animals/cow-top-down.png' with { loader: 'file' };
import blackDog from '../assets/animals/dog-top-down (1).png' with { loader: 'file' };
import whiteDog from '../assets/animals/dog-top-down (2).png' with { loader: 'file' };
import spottedDog from '../assets/animals/dog-top-down (3).png' with { loader: 'file' };
import goldenDog from '../assets/animals/dog-top-down (4).png' with { loader: 'file' };
import brownDog from '../assets/animals/dog-top-down.png' with { loader: 'file' };
import blackHorse from '../assets/animals/horse-top-down (1).png' with { loader: 'file' };
import whiteHorse from '../assets/animals/horse-top-down (2).png' with { loader: 'file' };
import chestnutHorse from '../assets/animals/horse-top-down (3).png' with { loader: 'file' };
import bayHorse from '../assets/animals/horse-top-down.png' with { loader: 'file' };
import spottedPig from '../assets/animals/pig-top-down (1).png' with { loader: 'file' };
import pinkPig from '../assets/animals/pig-top-down.png' with { loader: 'file' };
import blackSheep from '../assets/animals/sheep-top-down (1).png' with { loader: 'file' };
import tanSheep from '../assets/animals/sheep-top-down (2).png' with { loader: 'file' };
import whiteSheep from '../assets/animals/sheep-top-down.png' with { loader: 'file' };
import hoodedFarmer from '../assets/people/farmer-top-down (1).png' with { loader: 'file' };
import farmerWithHoe from '../assets/people/farmer-top-down (2).png' with { loader: 'file' };
import farmerWithSpade from '../assets/people/farmer-top-down (3).png' with { loader: 'file' };
import blueFarmer from '../assets/people/farmer-top-down (4).png' with { loader: 'file' };
import strawHatFarmer from '../assets/people/farmer-top-down.png' with { loader: 'file' };
import redDarkKnight from '../assets/people/knight-top-down (1).png' with { loader: 'file' };
import blueSteelKnight from '../assets/people/knight-top-down (2).png' with { loader: 'file' };
import blueDarkKnight from '../assets/people/knight-top-down (3).png' with { loader: 'file' };
import greenAxeKnight from '../assets/people/knight-top-down (4).png' with { loader: 'file' };
import greenSpearKnight from '../assets/people/knight-top-down (5).png' with { loader: 'file' };
import greenPlumeKnight from '../assets/people/knight-top-down (6).png' with { loader: 'file' };
import goldPlumeKnight from '../assets/people/knight-top-down (7).png' with { loader: 'file' };
import goldSpearKnight from '../assets/people/knight-top-down (8).png' with { loader: 'file' };
import goldSwordKnight from '../assets/people/knight-top-down (9).png' with { loader: 'file' };
import redSteelKnight from '../assets/people/knight-top-down.png' with { loader: 'file' };
import greenMerchant from '../assets/people/merchant-top-down (1).png' with { loader: 'file' };
import merchantWithCoins from '../assets/people/merchant-top-down (2).png' with { loader: 'file' };
import blueMerchant from '../assets/people/merchant-top-down (3).png' with { loader: 'file' };
import purpleMerchant from '../assets/people/merchant-top-down (4).png' with { loader: 'file' };
import brownMerchant from '../assets/people/merchant-top-down (5).png' with { loader: 'file' };
import redMerchant from '../assets/people/merchant-top-down.png' with { loader: 'file' };
import brownTraveller from '../assets/people/traveller-top-down (1).png' with { loader: 'file' };
import greyTraveller from '../assets/people/traveller-top-down (2).png' with { loader: 'file' };
import greenTraveller from '../assets/people/traveller-top-down (3).png' with { loader: 'file' };
import blueTraveller from '../assets/people/traveller-top-down (4).png' with { loader: 'file' };
import blueCloakTraveller from '../assets/people/traveller-top-down (5).png' with {
  loader: 'file',
};
import redCloakTraveller from '../assets/people/traveller-top-down (6).png' with { loader: 'file' };
import redHoodedTraveller from '../assets/people/traveller-top-down (7).png' with {
  loader: 'file',
};
import greenStaffTraveller from '../assets/people/traveller-top-down.png' with { loader: 'file' };
import warriorSheet from '../assets/people/Medieval Warrior Sprite Sheet.png' with {
  loader: 'file',
};
import vikingWarrior from '../assets/people/Top-Down Viking Warrior with Shield and Axe.png' with {
  loader: 'file',
};
import bees from '../assets/animals/Cartoon Bee Spritesheet Animation.png' with { loader: 'file' };
import type { CreatureKind } from './catalog';
import type { importedCreatureCatalog } from './imported-creature-catalog';
import type { SpriteSource } from './prop-sprites';

const horseCrop = [185, 41, 142, 431] as const;
const sheepCrop = [138, 53, 236, 365] as const;
const chickenCrop = [142, 51, 228, 389] as const;
const dogCrop = [175, 55, 162, 404] as const;
const pitchforkFarmerCrop = [150, 47, 217, 328] as const;
const swordKnightCrop = [72, 38, 338, 346] as const;
const spearKnightCrop = [72, 33, 339, 351] as const;
const cappedMerchantCrop = [148, 87, 216, 255] as const;
const tallTravellerCrop = [154, 67, 264, 297] as const;
const stafflessTravellerCrop = [154, 102, 204, 262] as const;
const cloakedTravellerCrop = [154, 67, 264, 281] as const;

export const creatureSprites: Partial<Record<CreatureKind, SpriteSource>> = {
  horse: [bayHorse, horseCrop],
  'black-horse': [blackHorse, horseCrop],
  'white-horse': [whiteHorse, horseCrop],
  'chestnut-horse': [chestnutHorse, horseCrop],
  cow: [cow, [164, 54, 184, 413]],
  sheep: [whiteSheep, sheepCrop],
  'black-sheep': [blackSheep, sheepCrop],
  'tan-sheep': [tanSheep, sheepCrop],
  pig: [pinkPig, [154, 55, 204, 361]],
  'spotted-pig': [spottedPig, [106, 144, 348, 231], true],
  chicken: [brownChicken, chickenCrop],
  'white-chicken': [whiteChicken, chickenCrop],
  'black-chicken': [blackChicken, chickenCrop],
  'golden-chicken': [goldenChicken, chickenCrop],
  dog: [brownDog, dogCrop],
  'black-dog': [blackDog, dogCrop],
  'white-dog': [whiteDog, dogCrop],
  'spotted-dog': [spottedDog, dogCrop],
  'golden-dog': [goldenDog, dogCrop],
  bee: [bees, [136, 113, 204, 196]],
  'bee-tucked-wings': [bees, [134, 397, 204, 196]],
  'bee-swept-wings': [bees, [132, 697, 204, 196]],
  villager: [strawHatFarmer, pitchforkFarmerCrop],
  'hooded-farmer': [hoodedFarmer, pitchforkFarmerCrop],
  'farmer-with-hoe': [farmerWithHoe, [150, 89, 217, 286]],
  'farmer-with-spade': [farmerWithSpade, [150, 56, 217, 319]],
  'blue-farmer': [blueFarmer, [150, 79, 212, 288]],
  merchant: [redMerchant, [148, 87, 227, 255]],
  'green-merchant': [greenMerchant, [148, 66, 227, 276]],
  'merchant-with-coins': [merchantWithCoins, [148, 94, 216, 248]],
  'blue-merchant': [blueMerchant, cappedMerchantCrop],
  'purple-merchant': [purpleMerchant, [148, 66, 232, 276]],
  'brown-merchant': [brownMerchant, cappedMerchantCrop],
  guard: [redSteelKnight, swordKnightCrop],
  'red-dark-knight': [redDarkKnight, swordKnightCrop],
  'blue-steel-knight': [blueSteelKnight, swordKnightCrop],
  'blue-dark-knight': [blueDarkKnight, swordKnightCrop],
  'green-axe-knight': [greenAxeKnight, [72, 63, 377, 321]],
  'green-spear-knight': [greenSpearKnight, spearKnightCrop],
  'green-plume-knight': [greenPlumeKnight, spearKnightCrop],
  'gold-plume-knight': [goldPlumeKnight, spearKnightCrop],
  'gold-spear-knight': [goldSpearKnight, spearKnightCrop],
  'gold-sword-knight': [goldSwordKnight, swordKnightCrop],
  traveller: [greenStaffTraveller, tallTravellerCrop],
  'brown-traveller': [brownTraveller, tallTravellerCrop],
  'grey-traveller': [greyTraveller, stafflessTravellerCrop],
  'green-traveller': [greenTraveller, stafflessTravellerCrop],
  'blue-traveller': [blueTraveller, tallTravellerCrop],
  'blue-cloak-traveller': [blueCloakTraveller, cloakedTravellerCrop],
  'red-cloak-traveller': [redCloakTraveller, cloakedTravellerCrop],
  'red-hooded-traveller': [redHoodedTraveller, cloakedTravellerCrop],
  'viking-warrior': [vikingWarrior, [163, 326, 1021, 674]],
  // The warrior artwork is packed in four rows with irregular spacing.
  'fur-clad-axeman': [warriorSheet, [8, 40, 323, 250]],
  'blue-swordsman': [warriorSheet, [328, 40, 288, 252]],
  'braided-raider': [warriorSheet, [629, 40, 321, 250]],
  'red-swordsman': [warriorSheet, [957, 45, 278, 241]],
  'woodland-swordsman': [warriorSheet, [5, 334, 299, 252]],
  'tattooed-hammer-warrior': [warriorSheet, [319, 334, 310, 255]],
  'red-spearman': [warriorSheet, [640, 314, 276, 300]],
  'quilted-mace-warrior': [warriorSheet, [943, 337, 305, 247]],
  'winged-helmet-raider': [warriorSheet, [8, 634, 317, 260]],
  'plumed-swordsman': [warriorSheet, [339, 629, 273, 269]],
  'green-axeman': [warriorSheet, [632, 643, 304, 250]],
  'hooded-spearman': [warriorSheet, [945, 617, 295, 295]],
  'topknot-raider': [warriorSheet, [5, 933, 321, 275]],
  'white-swordsman': [warriorSheet, [331, 947, 286, 263]],
  'sun-shield-warrior': [warriorSheet, [628, 947, 313, 258]],
  'wolf-cloak-spearman': [warriorSheet, [942, 929, 297, 277]],
} satisfies Record<Exclude<CreatureKind, keyof typeof importedCreatureCatalog>, SpriteSource>;
