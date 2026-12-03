// These failure-path tests must not enter HTML extraction. A stub that
// throws prevents a false pass if a test unexpectedly reaches the parser.
export class DOMParser {
 parseFromString(): never {throw new Error("DOM parsing is not mocked in restaurant failure-path tests");}
}
