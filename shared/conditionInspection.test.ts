import { describe, expect, it } from "vitest";
import { conditionViews, missingConditionViews, isRegularInspectionOpen, validOdometer } from "./conditionInspection";
describe("vehicle handoff inspection",()=>{
  it("requires the six distinct photo views even with duplicate photos",()=>{
    expect(missingConditionViews(conditionViews.map(view=>({view})))).toEqual([]);
    expect(missingConditionViews([{view:"front"},{view:"front"}])).toHaveLength(5);
  });
  it("opens pickup only when ready and return only for active or returning rental",()=>{
    expect(isRegularInspectionOpen("ready_for_pickup","pickup")).toBe(true);
    expect(isRegularInspectionOpen("agreement_pending","pickup")).toBe(false);
    expect(isRegularInspectionOpen("ready_for_pickup","return")).toBe(false);
    expect(isRegularInspectionOpen("active_rental","return")).toBe(true);
    expect(isRegularInspectionOpen("return_pending","return")).toBe(true);
    expect(isRegularInspectionOpen("completed","return")).toBe(false);
  });
  it("accepts actual whole-number odometer readings only",()=>{
    expect(validOdometer(15400)).toBe(true);
    expect(validOdometer(-1)).toBe(false);
    expect(validOdometer(10.5)).toBe(false);
  });
});
