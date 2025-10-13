# @faustwp/core
 ## Original package informations : 
[![NPM version](https://img.shields.io/npm/v/@faustwp/core?color=7e5cef&style=flat-square)](https://www.npmjs.com/package/@faustwp/core)
[![License](https://img.shields.io/npm/l/@faustwp/core?color=7e5cef&style=flat-square)](https://github.com/wpengine/faustjs/blob/canary/LICENSE)
[![Downloads per month](https://img.shields.io/npm/dm/@faustwp/core?color=7e5cef&style=flat-square&label=@faustwp/core)](https://www.npmjs.com/package/@faustwp/core)
[![Downloads per week](https://img.shields.io/npm/dw/@faustwp/core?color=7e5cef&style=flat-square&label=@faustwp/core)](https://www.npmjs.com/package/@faustwp/core)


Faust is a toolkit that aims to make headless WordPress as streamlined as classic WordPress for both developers and publishers.

## Major Changes

### `getWordpressProps` function

The `getWordpressProps` function has been extended with the following improvements:

- **New keys available in the `props` object**, giving developers more control over configuration.  
- The plugin can now work with a **dynamic GraphQL endpoint**, allowing greater flexibility across environments.  
- Developers can use a predefined **FaustTemplate** for simpler template resolution.  
- The **active locale** can be enforced with a custom value.  
- The function checks whether the `language` field exists on the **Page** post type, and returns a **404** if the value does not match the active locale.  


### Note : Changes are & should be always written in logs
  
 <a href="/CHANGELOG.md">
  <i> CHANGELOG.md </i>
 </a> 
