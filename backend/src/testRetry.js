
import assert from "node:assert/strict";

import {
    calculerDelaiRetry
} from "./services/graphSyncService.js";

console.log("==============================");
console.log("TEST RETRY BACKOFF");
console.log("==============================");

const tests = [
    [1, 5000],
    [2, 10000],
    [3, 20000],
    [4, 40000],
    [5, 80000],
    [6, 160000],
    [7, 300000],
    [8, 300000],
    [20, 300000]
];

for (const [tentative, attendu] of tests) {

    const resultat =
        calculerDelaiRetry(tentative);

    assert.equal(resultat, attendu);

    console.log(
        `[OK] Tentative ${tentative} : ${resultat / 1000}s`
    );
}

console.log("==============================");
console.log("RETRY BACKOFF OK - 9/9");
console.log("==============================");
