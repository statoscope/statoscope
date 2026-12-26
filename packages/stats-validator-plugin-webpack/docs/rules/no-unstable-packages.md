# No unstable packages

Report each bundled package instance whose version has a SemVer prerelease identifier.
For example, `1.0.0-alpha` and `2.0.0-rc.1` trigger this rule. A zero major version
(`0.9.0`) or build metadata alone (`1.0.0+build.5`) passes.

The rule uses package versions recorded in the input stats. It skips instances
with missing or invalid versions.

## Example

```json
{
  "@statoscope/webpack/no-unstable-packages": ["error"]
}
```

If only one copy of `foo` uses version `1.0.0-alpha`, the report identifies that
copy by its installation path.

## Options

Use `exclude` to allow specific packages or skip compilations. A string or regular
expression matches a package name. Use an object to specify the target type.

```json
{
  "@statoscope/webpack/no-unstable-packages": [
    "error",
    {
      "exclude": ["preview-widget", { "type": "compilation", "name": "demo" }]
    }
  ]
}
```
