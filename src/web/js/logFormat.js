'use strict';

/** Pure log formatting helpers: loaded by the browser (window.LogFormat) and by mocha (module.exports) **/
(function (root) {
  const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, char => HTML_ESCAPES[char]);
  }

  function buildGeolocationUrlService(lat = '', lng = '') {
    return `https://www.google.com/maps/?q=${lat},${lng}`;
  }

  /** Escape the raw log line first, then add our own links (IP & geolocation) **/
  function formatLogLine(logLine, fullLog, constants) {
    logLine = escapeHtml(logLine);
    if (!fullLog) {
      logLine = logLine.replace(constants.DATE_REGEX, '');
      logLine = logLine.replace(constants.MILLISEC_REGEX, ' |');
      logLine = logLine.replace(constants.LOG_LEVEL_REGEX, '|');
      logLine = logLine.replace(constants.FILE_REGEX, '|');
    }
    logLine = logLine.replace(constants.IP_REGEX, function (match, ip) {
      return '[<a href="' + constants.IP_LOCATION_SERVICE_URL + encodeURIComponent(ip) + '" title="Localize IP" target="_blank">' + ip + '</a>_';
    });
    logLine = logLine.replace(constants.GEOLOCATION_REGEX, function (match, lat, lng) {
      return '<a href="' + buildGeolocationUrlService(lat, lng) + '" title="Geolocation" target="_blank">' + match.slice(0, -1) + '</a>]';
    });
    return logLine;
  }

  /** Append a line to the displayed log array (in place). Once it exceeds maxLines + margin, trim it down to the last maxLines:
      trimming by batch avoids rewriting every displayed row at each new line **/
  function appendLogLine(lines, line, maxLines, margin = 0) {
    lines.push(line);
    if (lines.length > maxLines + margin) lines.splice(0, lines.length - maxLines);
    return lines;
  }

  const LogFormat = { escapeHtml, formatLogLine, appendLogLine };
  if (typeof module !== 'undefined' && module.exports) module.exports = LogFormat;
  else root.LogFormat = LogFormat;
})(this);
