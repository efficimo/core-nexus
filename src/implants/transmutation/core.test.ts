import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { allCases, convertCase, words } from "./core";

describe("words", () => {
  test("humps, acronyms, separators and digits", () => {
    assert.deepEqual(words("XMLHttpRequest"), ["XML", "Http", "Request"]);
    assert.deepEqual(words("user_id-2fa.code/path name"), [
      "user",
      "id",
      "2fa",
      "code",
      "path",
      "name",
    ]);
    assert.deepEqual(words("XML2Json utf8"), ["XML2", "Json", "utf8"]);
    assert.deepEqual(words("getHTTPSUrl"), ["get", "HTTPS", "Url"]);
    assert.deepEqual(words("  été àLaPlage "), ["été", "à", "La", "Plage"]);
    assert.deepEqual(words("---"), []);
  });
});

describe("accents and marks", () => {
  test("a decomposed text reads as the composed one", () => {
    assert.deepEqual(words("été àLaPlage".normalize("NFD")), ["été", "à", "La", "Plage"]);
  });

  test("marks stay with their letter", () => {
    // M̃ and x̂ have no composed form.
    assert.deepEqual(words("M\u0303on x\u0302Y"), ["M\u0303on", "x\u0302", "Y"]);
    assert.deepEqual(words("हिन्दी भाषा"), ["हिन्दी", "भाषा"]);
  });
});

describe("convertCase", () => {
  const src = "parse XML_http-request v2";
  test("every case", () => {
    assert.deepEqual(Object.fromEntries(allCases(src).map((c) => [c.id, c.value])), {
      camel: "parseXmlHttpRequestV2",
      pascal: "ParseXmlHttpRequestV2",
      snake: "parse_xml_http_request_v2",
      constant: "PARSE_XML_HTTP_REQUEST_V2",
      kebab: "parse-xml-http-request-v2",
      train: "Parse-Xml-Http-Request-V2",
      dot: "parse.xml.http.request.v2",
      path: "parse/xml/http/request/v2",
      title: "Parse Xml Http Request V2",
      sentence: "Parse xml http request v2",
      lower: "parse xml http request v2",
      upper: "PARSE XML HTTP REQUEST V2",
    });
  });

  test("line by line", () => {
    assert.equal(convertCase("userId\n\nfirst name", "snake"), "user_id\n\nfirst_name");
  });
});
