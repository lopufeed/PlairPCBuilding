import test from 'node:test';
import assert from 'node:assert/strict';
import {languageFor} from '../src/locale.mjs';

test('Russian browser locale including regional variants',()=>{
 for(const tag of ['ru','ru-RU','ru-KZ','RU','ru_BY'])assert.equal(languageFor(tag),'ru');
});
test('Use English for other or unknown browser languages',()=>{
 for(const tag of ['en-US','de','fr-CA','uk-UA','be-RU','rue','',undefined])assert.equal(languageFor(tag),'en');
});
