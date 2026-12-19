import React from "react";
export function Plane() {
  return (
    <svg
      aria-hidden="true"
      className="plane"
      viewBox="0 0 400 174"
      fill="none"
      stroke="#20242b"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        d="M9 119C44 145 106 149 139 105C178 52 119 47 117 92C115 149 212 133 251 78"
        strokeDasharray="6 7"
      />
      <g transform="rotate(-6 300 62)">
        <path d="M235 47L374 14L310 120L286 85L264 102L265 68Z" fill="#fff" />
        <path d="M235 47L374 14L265 68Z" fill="#ff764a" />
        <path d="M265 68L374 14L278 76L264 102Z" fill="#ffdccb" />
        <path d="M278 76L287 85L264 102Z" fill="#212632" />
        <path d="M278 76L374 14L310 120Z" fill="#ff622f" />
        <path d="M287 77L359 26" stroke="#ffad8a" strokeWidth="2.5" />
      </g>
      <g stroke="#aab4c4" strokeWidth="1.5">
        <path
          d="M54 59h51c1-8-5-12-12-11-3-17-25-16-28 1-6-1-11 3-11 10Z"
          fill="white"
        />
        <path
          d="M341 132h38c0-6-4-9-9-8-3-13-20-12-21 1-5-1-8 2-8 7Z"
          fill="white"
        />
      </g>
    </svg>
  );
}
export function Folder() {
  return (
    <svg
      aria-hidden="true"
      width="130"
      height="104"
      viewBox="0 0 140 112"
      fill="none"
      stroke="#232834"
      strokeWidth="2"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <ellipse cx="71" cy="98" rx="50" ry="5" fill="#e7e8ed" stroke="none" />
      <g transform="rotate(-10 70 65)">
        <path
          d="M24 87V33Q24 27 30 27H54L62 36H109Q115 36 115 42V90H30Q24 90 24 87"
          fill="#fc743e"
        />
        <rect x="45" y="18" width="56" height="63" rx="4" fill="#ffe5d5" />
        <g transform="rotate(16 77 49)">
          <rect x="48" y="13" width="55" height="68" rx="4" fill="white" />
          <circle cx="62" cy="28" r="5" fill="#ff9060" />
          <path
            d="M54 39Q62 28 70 39M77 27h17M77 34h12M56 47h38M56 53h30"
            strokeWidth="1.8"
          />
        </g>
        <path
          d="M25 88L31 53Q32 48 37 48H116Q122 48 121 54L115 87Q114 94 107 94H32Q24 94 25 88Z"
          fill="#ff6935"
        />
        <path d="M34 57L35 54Q35 52 39 52H115" stroke="#ffb18f" />
        <path
          d="M69 80V62M62 69L69 62L76 69"
          stroke="white"
          strokeWidth="3.5"
        />
      </g>
    </svg>
  );
}
