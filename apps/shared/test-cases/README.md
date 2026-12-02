# test-cases

The rules of the app written as data, so the Kotlin, Swift and TypeScript test suites read the same
cases and the three apps cannot differ without a test failing
([ADR-0041](../../../docs/adr/0041-ios-app-swiftui-all-native.md)): the validation of a preset
(the ranges of [TICKWAVE-FILE §4](../../../tickwave/docs/TICKWAVE-FILE.md#4-validation) and the
reactions of [METRONOMY-FILE §6](../../../docs/METRONOMY-FILE.md#6-validation)), the unique names of
[ADR-0034](../../../docs/adr/0034-preset-and-setlist-names-are-unique.md), the transaction of
[ADR-0033](../../../docs/adr/0033-deleting-a-preset-in-use-takes-it-out-of-its-setlists.md).

One file per rule, each case an input and what must come out.
