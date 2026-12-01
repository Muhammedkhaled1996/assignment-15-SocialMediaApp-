"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PrivacyEnum = exports.ReactionEnum = void 0;
var ReactionEnum;
(function (ReactionEnum) {
    ReactionEnum[ReactionEnum["LIKE"] = 0] = "LIKE";
    ReactionEnum[ReactionEnum["SAD"] = 1] = "SAD";
    ReactionEnum[ReactionEnum["HAPPY"] = 2] = "HAPPY";
    ReactionEnum[ReactionEnum["LOVE"] = 3] = "LOVE";
})(ReactionEnum || (exports.ReactionEnum = ReactionEnum = {}));
var PrivacyEnum;
(function (PrivacyEnum) {
    PrivacyEnum[PrivacyEnum["PUBLIC"] = 0] = "PUBLIC";
    PrivacyEnum[PrivacyEnum["FRIENDS"] = 1] = "FRIENDS";
    PrivacyEnum[PrivacyEnum["ONLY_ME"] = 2] = "ONLY_ME";
})(PrivacyEnum || (exports.PrivacyEnum = PrivacyEnum = {}));
