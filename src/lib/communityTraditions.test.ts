import {describe,it,expect} from "vitest";
import {decodeKeeps,toggleKeep,passportStops} from "./communityTraditions";
const id="11111111-1111-4111-8111-111111111111";
describe("personal community traditions",()=>{
 it("saves and removes exact public places and valid personal stamps",()=>{
  const empty=decodeKeeps(null,"default");
  const saved=toggleKeep(empty,"default","places",id);
  expect(decodeKeeps(JSON.stringify(saved),"default").places).toEqual([id]);
  expect(toggleKeep(saved,"default","places",id).places).toEqual([]);
  expect(toggleKeep(empty,"default","stamps","shore").stamps).toEqual(["shore"]);
  expect(()=>toggleKeep(empty,"other","stamps","shore")).toThrow();
  expect(decodeKeeps(JSON.stringify({places:[id,id,"bad"],stamps:["shore","meal","bogus"]}),"other")).toEqual({places:[id],stamps:["meal"]});
  expect(passportStops("other").every(s=>!s.pilotOnly)).toBe(true);
 });
});
