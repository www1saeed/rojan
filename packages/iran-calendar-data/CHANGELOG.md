# Changelog

## Unreleased

- Holidays on a fixed solar day are also found outside 1405 and 1406, from the year in the new field `since` on.
  After 1406 they have `expected: true`. Before, `on` and `between` returned nothing there.
- 30 Esfand, a holiday in leap years.

## 0.1.0

- First version: conversion between the three calendars, and the holidays and occasions of the solar years
  1405 and 1406.
