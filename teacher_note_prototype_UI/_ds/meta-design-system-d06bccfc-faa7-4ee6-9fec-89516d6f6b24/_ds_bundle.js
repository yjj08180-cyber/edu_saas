/* @ds-bundle: {"format":3,"namespace":"MetaDesignSystem_d06bcc","components":[{"name":"Button","sourcePath":"components/buttons/Button.jsx"},{"name":"IconButton","sourcePath":"components/buttons/IconButton.jsx"},{"name":"PillTab","sourcePath":"components/buttons/PillTab.jsx"},{"name":"Badge","sourcePath":"components/feedback/Badge.jsx"},{"name":"ColorSwatch","sourcePath":"components/forms/ColorSwatch.jsx"},{"name":"Input","sourcePath":"components/forms/Input.jsx"},{"name":"RadioOption","sourcePath":"components/forms/RadioOption.jsx"},{"name":"Breadcrumb","sourcePath":"components/navigation/Breadcrumb.jsx"},{"name":"PromoBanner","sourcePath":"components/navigation/PromoBanner.jsx"},{"name":"Card","sourcePath":"components/surfaces/Card.jsx"}],"sourceHashes":{"components/buttons/Button.jsx":"23a0c5213187","components/buttons/IconButton.jsx":"527025155434","components/buttons/PillTab.jsx":"f4911426b08e","components/feedback/Badge.jsx":"1dac360955be","components/forms/ColorSwatch.jsx":"2ad9af8fd892","components/forms/Input.jsx":"000f0bc43e5a","components/forms/RadioOption.jsx":"2fcbf619f312","components/navigation/Breadcrumb.jsx":"c8178aa70cf2","components/navigation/PromoBanner.jsx":"35f4a8ed9c09","components/surfaces/Card.jsx":"bd6203f2ed2e","ui_kits/commerce/Pdp.jsx":"836638988825","ui_kits/marketing/Marketing.jsx":"d5756a7bb5fa"},"inlinedExternals":[],"unexposedExports":[]} */

(() => {

const __ds_ns = (window.MetaDesignSystem_d06bcc = window.MetaDesignSystem_d06bcc || {});

const __ds_scope = {};

(__ds_ns.__errors = __ds_ns.__errors || []);

// components/buttons/Button.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/**
 * Meta Button — pill-shaped CTA. Buttons are NEVER squared in this system.
 *
 * variants:
 *   primary   — black pill, marketing surfaces ("Shop", "Pre-order")
 *   buy       — cobalt pill, commerce flows ONLY ("Add to cart", "Configure")
 *   secondary — outlined ghost, paired with primary in dual-CTA heroes
 *   ghost     — quiet outlined tertiary CTA
 */
function Button({
  children,
  variant = 'primary',
  disabled = false,
  pressed = false,
  fullWidth = false,
  type = 'button',
  onClick,
  style,
  ...rest
}) {
  const base = {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    fontFamily: 'var(--font-body)',
    fontSize: '14px',
    fontWeight: 700,
    lineHeight: 1.43,
    letterSpacing: '-0.14px',
    borderRadius: 'var(--radius-full)',
    cursor: disabled ? 'not-allowed' : 'pointer',
    border: 'none',
    width: fullWidth ? '100%' : 'auto',
    transition: 'background-color 150ms ease-out, border-color 150ms ease-out, color 150ms ease-out',
    whiteSpace: 'nowrap'
  };
  const variants = {
    primary: {
      padding: '14px 30px',
      background: disabled ? 'var(--color-disabled-text)' : pressed ? 'var(--color-charcoal)' : 'var(--color-ink-button)',
      color: 'var(--color-on-ink-button)'
    },
    buy: {
      padding: '14px 30px',
      background: disabled ? 'var(--color-disabled-text)' : pressed ? 'var(--color-primary-deep)' : 'var(--color-primary)',
      color: 'var(--color-on-primary)'
    },
    secondary: {
      padding: '12px 28px',
      background: 'transparent',
      color: 'var(--color-ink-deep)',
      border: '2px solid var(--color-ink-deep)',
      opacity: disabled ? 0.4 : 1
    },
    ghost: {
      padding: '10px 22px',
      background: 'transparent',
      color: 'var(--color-ink-deep)',
      border: '2px solid var(--overlay-ink-12)',
      opacity: disabled ? 0.4 : 1
    }
  };
  return /*#__PURE__*/React.createElement("button", _extends({
    type: type,
    disabled: disabled,
    onClick: onClick,
    style: {
      ...base,
      ...variants[variant],
      ...style
    }
  }, rest), children);
}
Object.assign(__ds_scope, { Button });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/buttons/Button.jsx", error: String((e && e.message) || e) }); }

// components/buttons/IconButton.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/**
 * IconButton — 40×40 circular utility button (carousel arrows, share, cart, account).
 * Pass a Lucide icon name via `icon` (rendered as <i data-lucide>) or any children.
 */
function IconButton({
  children,
  icon,
  label,
  size = 40,
  onClick,
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    "aria-label": label,
    onClick: onClick,
    style: {
      width: size,
      height: size,
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 'var(--radius-circle)',
      background: 'var(--color-canvas)',
      color: 'var(--color-ink)',
      border: '1px solid var(--color-hairline-soft)',
      cursor: 'pointer',
      transition: 'background-color 150ms ease-out',
      ...style
    }
  }, rest), icon ? /*#__PURE__*/React.createElement("i", {
    "data-lucide": icon,
    style: {
      width: 20,
      height: 20
    }
  }) : children);
}
Object.assign(__ds_scope, { IconButton });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/buttons/IconButton.jsx", error: String((e && e.message) || e) }); }

// components/buttons/PillTab.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/**
 * PillTab — top-of-page category navigation pill ("Glasses / Quest / Apps").
 * Active state fills with ink-deep and drops the border.
 */
function PillTab({
  children,
  active = false,
  onClick,
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    onClick: onClick,
    style: {
      fontFamily: 'var(--font-body)',
      fontSize: '14px',
      fontWeight: 700,
      letterSpacing: '-0.14px',
      lineHeight: 1.43,
      padding: '8px 16px',
      borderRadius: 'var(--radius-full)',
      cursor: 'pointer',
      transition: 'background-color 150ms ease-out, color 150ms ease-out',
      background: active ? 'var(--color-ink-deep)' : 'var(--color-canvas)',
      color: active ? 'var(--color-canvas)' : 'var(--color-ink)',
      border: active ? '1px solid var(--color-ink-deep)' : '1px solid var(--color-hairline)',
      ...style
    }
  }, rest), children);
}
Object.assign(__ds_scope, { PillTab });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/buttons/PillTab.jsx", error: String((e && e.message) || e) }); }

// components/feedback/Badge.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/**
 * Badge — pill status chip. Always full-radius.
 *
 * tone:
 *   promo     — yellow fill, ink-deep text ("Limited time")
 *   attention — amber fill, white text ("Almost gone")
 *   success   — green fill, white text ("In stock")
 *   critical  — red fill, white text ("Out of stock")
 */
function Badge({
  children,
  tone = 'promo',
  style,
  ...rest
}) {
  const tones = {
    promo: {
      background: 'var(--color-warning)',
      color: 'var(--color-ink-deep)'
    },
    attention: {
      background: 'var(--color-attention)',
      color: 'var(--color-canvas)'
    },
    success: {
      background: 'var(--color-success)',
      color: 'var(--color-canvas)'
    },
    critical: {
      background: 'var(--color-critical)',
      color: 'var(--color-canvas)'
    }
  };
  return /*#__PURE__*/React.createElement("span", _extends({
    style: {
      display: 'inline-flex',
      alignItems: 'center',
      fontFamily: 'var(--font-body)',
      fontSize: '12px',
      fontWeight: 700,
      lineHeight: 1.33,
      padding: '4px 10px',
      borderRadius: 'var(--radius-full)',
      ...tones[tone],
      ...style
    }
  }, rest), children);
}
Object.assign(__ds_scope, { Badge });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/feedback/Badge.jsx", error: String((e && e.message) || e) }); }

// components/forms/ColorSwatch.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/**
 * ColorSwatch — round color/material picker (frame finishes, glass colors).
 * 32px diameter; selected shows a 2px white ring inside a cobalt outer ring.
 */
function ColorSwatch({
  color,
  selected = false,
  label,
  size = 32,
  onClick,
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("button", _extends({
    type: "button",
    "aria-label": label,
    "aria-pressed": selected,
    onClick: onClick,
    style: {
      width: size,
      height: size,
      padding: 0,
      borderRadius: '50%',
      background: color,
      cursor: 'pointer',
      border: '2px solid var(--color-canvas)',
      boxShadow: selected ? '0 0 0 2px var(--color-radio-selected)' : '0 0 0 1px var(--color-hairline)',
      transition: 'box-shadow 150ms ease-out',
      ...style
    }
  }, rest));
}
Object.assign(__ds_scope, { ColorSwatch });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/ColorSwatch.jsx", error: String((e && e.message) || e) }); }

// components/forms/Input.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/**
 * Input — standard form field. 44px height, 8px radius.
 * Focused state switches the border to 2px Facebook blue; error to critical-strong.
 */
function Input({
  label,
  helper,
  error,
  value,
  placeholder,
  type = 'text',
  onChange,
  id,
  style,
  ...rest
}) {
  const [focused, setFocused] = React.useState(false);
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);
  const borderColor = error ? 'var(--color-critical-strong)' : focused ? 'var(--color-fb-blue)' : 'var(--color-hairline)';
  const borderWidth = focused && !error ? 2 : 1;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      fontFamily: 'var(--font-body)',
      ...style
    }
  }, label && /*#__PURE__*/React.createElement("label", {
    htmlFor: inputId,
    style: {
      display: 'block',
      fontSize: '14px',
      fontWeight: 700,
      letterSpacing: '-0.14px',
      color: 'var(--color-ink)',
      marginBottom: '6px'
    }
  }, label), /*#__PURE__*/React.createElement("input", _extends({
    id: inputId,
    type: type,
    value: value,
    placeholder: placeholder,
    onChange: onChange,
    onFocus: () => setFocused(true),
    onBlur: () => setFocused(false),
    style: {
      boxSizing: 'border-box',
      width: '100%',
      height: '44px',
      padding: '0 12px',
      fontSize: '16px',
      fontFamily: 'var(--font-body)',
      color: 'var(--color-ink)',
      background: 'var(--color-canvas)',
      borderRadius: 'var(--radius-lg)',
      border: `${borderWidth}px solid ${borderColor}`,
      outline: 'none',
      transition: 'border-color 150ms ease-out'
    }
  }, rest)), (helper || error) && /*#__PURE__*/React.createElement("div", {
    style: {
      fontSize: '14px',
      marginTop: '6px',
      letterSpacing: '-0.14px',
      color: error ? 'var(--color-critical-strong)' : 'var(--color-steel)'
    }
  }, error || helper));
}
Object.assign(__ds_scope, { Input });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/Input.jsx", error: String((e && e.message) || e) }); }

// components/forms/RadioOption.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/**
 * RadioOption — configurator option card (storage, shipping, variant).
 * Selected state switches to a 2px deep-cobalt border.
 */
function RadioOption({
  title,
  description,
  price,
  selected = false,
  name,
  value,
  onChange,
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("label", _extends({
    style: {
      display: 'flex',
      alignItems: 'flex-start',
      gap: '12px',
      cursor: 'pointer',
      fontFamily: 'var(--font-body)',
      background: 'var(--color-canvas)',
      borderRadius: 'var(--radius-lg)',
      padding: 'var(--space-lg)',
      border: selected ? '2px solid var(--color-radio-selected)' : '1px solid var(--overlay-ink-12)',
      transition: 'border-color 150ms ease-out',
      ...style
    }
  }, rest), /*#__PURE__*/React.createElement("span", {
    style: {
      flexShrink: 0,
      width: 20,
      height: 20,
      marginTop: 2,
      borderRadius: '50%',
      border: selected ? '6px solid var(--color-radio-selected)' : '2px solid var(--color-hairline)',
      boxSizing: 'border-box',
      transition: 'border 150ms ease-out'
    }
  }), /*#__PURE__*/React.createElement("input", {
    type: "radio",
    name: name,
    value: value,
    checked: selected,
    onChange: onChange,
    style: {
      position: 'absolute',
      opacity: 0,
      width: 0,
      height: 0
    }
  }), /*#__PURE__*/React.createElement("span", {
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      gap: '8px'
    }
  }, /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: '16px',
      fontWeight: 700,
      letterSpacing: '-0.16px',
      color: 'var(--color-ink-deep)'
    }
  }, title), price && /*#__PURE__*/React.createElement("span", {
    style: {
      fontSize: '16px',
      fontWeight: 700,
      letterSpacing: '-0.16px',
      color: 'var(--color-ink-deep)'
    }
  }, price)), description && /*#__PURE__*/React.createElement("span", {
    style: {
      display: 'block',
      fontSize: '14px',
      letterSpacing: '-0.14px',
      color: 'var(--color-steel)',
      marginTop: 4
    }
  }, description)));
}
Object.assign(__ds_scope, { RadioOption });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/forms/RadioOption.jsx", error: String((e && e.message) || e) }); }

// components/navigation/Breadcrumb.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/**
 * Breadcrumb — inline path above a product hero.
 * items: array of { label, href }. Last item renders as the active leaf.
 */
function Breadcrumb({
  items = [],
  style,
  ...rest
}) {
  return /*#__PURE__*/React.createElement("nav", _extends({
    style: {
      display: 'flex',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: '8px',
      fontFamily: 'var(--font-body)',
      fontSize: '14px',
      letterSpacing: '-0.14px',
      ...style
    }
  }, rest), items.map((item, i) => {
    const last = i === items.length - 1;
    return /*#__PURE__*/React.createElement(React.Fragment, {
      key: i
    }, last ? /*#__PURE__*/React.createElement("span", {
      style: {
        color: 'var(--color-ink)',
        fontWeight: 700
      }
    }, item.label) : /*#__PURE__*/React.createElement("a", {
      href: item.href || '#',
      style: {
        color: 'var(--color-steel)',
        textDecoration: 'none'
      }
    }, item.label), !last && /*#__PURE__*/React.createElement("span", {
      style: {
        color: 'var(--color-stone)'
      }
    }, "\u203A"));
  }));
}
Object.assign(__ds_scope, { Breadcrumb });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/Breadcrumb.jsx", error: String((e && e.message) || e) }); }

// components/navigation/PromoBanner.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/**
 * PromoBanner — sticky full-width strip ABOVE the top nav for time-bound offers.
 * tone: dark (ink-deep) or yellow (warning).
 */
function PromoBanner({
  children,
  cta,
  href = '#',
  tone = 'dark',
  onCta,
  style,
  ...rest
}) {
  const tones = {
    dark: {
      background: 'var(--color-ink-deep)',
      color: 'var(--color-canvas)'
    },
    yellow: {
      background: 'var(--color-warning)',
      color: 'var(--color-ink-deep)'
    }
  };
  return /*#__PURE__*/React.createElement("div", _extends({
    style: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '12px',
      fontFamily: 'var(--font-body)',
      fontSize: '14px',
      fontWeight: 700,
      letterSpacing: '-0.14px',
      padding: '12px 24px',
      textAlign: 'center',
      ...tones[tone],
      ...style
    }
  }, rest), /*#__PURE__*/React.createElement("span", null, children), cta && /*#__PURE__*/React.createElement("a", {
    href: href,
    onClick: onCta,
    style: {
      color: 'inherit',
      textDecoration: 'underline',
      fontWeight: 700,
      whiteSpace: 'nowrap'
    }
  }, cta));
}
Object.assign(__ds_scope, { PromoBanner });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/navigation/PromoBanner.jsx", error: String((e && e.message) || e) }); }

// components/surfaces/Card.jsx
try { (() => {
function _extends() { return _extends = Object.assign ? Object.assign.bind() : function (n) { for (var e = 1; e < arguments.length; e++) { var t = arguments[e]; for (var r in t) ({}).hasOwnProperty.call(t, r) && (n[r] = t[r]); } return n; }, _extends.apply(null, arguments); }
/**
 * Card — Meta's surface family. Photographic cards use 32px rounding; icon
 * tiles use 16px. Flat by default; checkout summary gets the sticky shadow.
 *
 * variant:
 *   feature      — white product-feature card, 32px radius, hairline border, 32px pad
 *   photo        — edge-to-edge photographic tile, NO chrome (image IS the surface)
 *   promo-strip  — dark full-width promo, ink-deep fill, 32px radius, 64px pad
 *   icon-feature — three-up reassurance tile, 16px radius, hairline border
 *   checkout     — sticky purchase summary, 16px radius, hairline + sticky shadow
 *   why-buy      — reassurance tile, 16px radius, taller padding
 *   warranty     — soft-cloud promo callout, 24px radius
 */
function Card({
  children,
  variant = 'feature',
  style,
  ...rest
}) {
  const base = {
    fontFamily: 'var(--font-body)',
    boxSizing: 'border-box'
  };
  const variants = {
    feature: {
      background: 'var(--color-canvas)',
      borderRadius: 'var(--radius-xxxl)',
      padding: 'var(--space-xxl)',
      border: '1px solid var(--color-hairline-soft)'
    },
    photo: {
      background: 'var(--color-canvas)',
      borderRadius: 'var(--radius-xxxl)',
      padding: 0,
      border: 'none',
      overflow: 'hidden'
    },
    'promo-strip': {
      background: 'var(--color-ink-deep)',
      color: 'var(--color-canvas)',
      borderRadius: 'var(--radius-xxxl)',
      padding: 'var(--space-section)'
    },
    'icon-feature': {
      background: 'var(--color-canvas)',
      borderRadius: 'var(--radius-xl)',
      padding: 'var(--space-xl)',
      border: '1px solid var(--color-hairline-soft)'
    },
    checkout: {
      background: 'var(--color-canvas)',
      borderRadius: 'var(--radius-xl)',
      padding: 'var(--space-xl)',
      border: '1px solid var(--color-hairline-soft)',
      boxShadow: 'var(--shadow-sticky-panel)'
    },
    'why-buy': {
      background: 'var(--color-canvas)',
      borderRadius: 'var(--radius-xl)',
      padding: 'var(--space-xxl) var(--space-xl)',
      border: '1px solid var(--color-hairline-soft)'
    },
    warranty: {
      background: 'var(--color-surface-soft)',
      borderRadius: 'var(--radius-xxl)',
      padding: 'var(--space-xxl)'
    }
  };
  return /*#__PURE__*/React.createElement("div", _extends({
    style: {
      ...base,
      ...variants[variant],
      ...style
    }
  }, rest), children);
}
Object.assign(__ds_scope, { Card });
})(); } catch (e) { __ds_ns.__errors.push({ path: "components/surfaces/Card.jsx", error: String((e && e.message) || e) }); }

// ui_kits/commerce/Pdp.jsx
try { (() => {
const {
  useState,
  useEffect
} = React;
const {
  Button,
  IconButton,
  Badge,
  Card,
  Breadcrumb,
  RadioOption,
  ColorSwatch,
  PromoBanner
} = window.MetaDesignSystem_d06bcc;
function ProductPhoto({
  sweep,
  glyph = 'glasses',
  height = '100%',
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      width: '100%',
      height,
      background: sweep || 'linear-gradient(135deg,#eef3fb,#dfe9f7)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      ...style
    }
  }, /*#__PURE__*/React.createElement("i", {
    "data-lucide": glyph,
    style: {
      width: 120,
      height: 120,
      color: 'rgba(10,19,23,0.30)',
      strokeWidth: 1.1
    }
  }));
}
const FRAMES = [{
  id: 'black',
  name: 'Matte Black',
  color: '#1c1e21',
  sweep: 'linear-gradient(135deg,#eef1f5,#dde3ea)'
}, {
  id: 'caramel',
  name: 'Caramel',
  color: '#8c6b4f',
  sweep: 'linear-gradient(135deg,#f6efe6,#ece0cf)'
}, {
  id: 'sand',
  name: 'Sand',
  color: '#c9b9a0',
  sweep: 'linear-gradient(135deg,#f7f3ec,#ece4d6)'
}, {
  id: 'blue',
  name: 'Shiny Blue',
  color: '#27496b',
  sweep: 'linear-gradient(135deg,#e8eef6,#d3e0ef)'
}];
const LENSES = [{
  id: 'g15',
  title: 'G15 Green',
  description: 'Classic tinted sunglass lens',
  price: 'Included'
}, {
  id: 'clear',
  title: 'Clear to Transitions',
  description: 'Adapts from clear to dark',
  price: '+$80'
}, {
  id: 'rx',
  title: 'Prescription',
  description: 'Single-vision or progressive',
  price: '+$120'
}];
function TopNav({
  cartCount
}) {
  return /*#__PURE__*/React.createElement("header", {
    style: {
      position: 'sticky',
      top: 0,
      zIndex: 20,
      background: 'var(--color-canvas)',
      borderBottom: '1px solid var(--color-hairline-soft)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "kit-container",
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 24,
      height: 68
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "../../assets/meta-wordmark.svg",
    height: "26",
    alt: "Meta"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "search",
    label: "Search"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "user",
    label: "Account"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative'
    }
  }, /*#__PURE__*/React.createElement(IconButton, {
    icon: "shopping-bag",
    label: "Cart"
  }), cartCount > 0 && /*#__PURE__*/React.createElement("span", {
    style: {
      position: 'absolute',
      top: -4,
      right: -4,
      minWidth: 18,
      height: 18,
      padding: '0 5px',
      background: 'var(--color-primary)',
      color: '#fff',
      borderRadius: 999,
      fontSize: 11,
      fontWeight: 700,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center'
    }
  }, cartCount))));
}
function Gallery({
  frame,
  activeImg,
  setActiveImg
}) {
  const thumbs = ['front', 'side', 'folded', 'detail'];
  const glyphs = {
    front: 'glasses',
    side: 'glasses',
    folded: 'glasses',
    detail: 'aperture'
  };
  return /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 16
    }
  }, /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, thumbs.map((t, i) => /*#__PURE__*/React.createElement("button", {
    key: t,
    onClick: () => setActiveImg(i),
    style: {
      width: 72,
      height: 72,
      padding: 12,
      borderRadius: 'var(--radius-lg)',
      cursor: 'pointer',
      background: 'var(--color-surface-soft)',
      border: activeImg === i ? '2px solid var(--color-ink-deep)' : '1px solid var(--color-hairline-soft)'
    }
  }, /*#__PURE__*/React.createElement("i", {
    "data-lucide": glyphs[t],
    style: {
      width: '100%',
      height: '100%',
      color: 'rgba(10,19,23,0.4)'
    }
  })))), /*#__PURE__*/React.createElement(Card, {
    variant: "photo",
    style: {
      flex: 1
    }
  }, /*#__PURE__*/React.createElement(ProductPhoto, {
    sweep: frame.sweep,
    glyph: "glasses",
    height: 520
  })));
}
function CheckoutRail({
  frame,
  setFrame,
  lens,
  setLens,
  onAdd,
  added
}) {
  const basePrice = 379;
  const lensAdd = lens === 'clear' ? 80 : lens === 'rx' ? 120 : 0;
  const total = basePrice + lensAdd;
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'sticky',
      top: 88,
      maxWidth: 380
    }
  }, /*#__PURE__*/React.createElement(Card, {
    variant: "checkout"
  }, /*#__PURE__*/React.createElement(Badge, {
    tone: "success",
    style: {
      marginBottom: 14
    }
  }, "In stock"), /*#__PURE__*/React.createElement("h1", {
    className: "ds-heading-sm",
    style: {
      margin: 0,
      color: 'var(--color-ink-deep)'
    }
  }, "Ray-Ban Meta \xB7 Skyler (Gen 2)"), /*#__PURE__*/React.createElement("div", {
    className: "ds-heading-sm",
    style: {
      marginTop: 8,
      color: 'var(--color-ink-deep)'
    }
  }, "$", total, ".00"), /*#__PURE__*/React.createElement("p", {
    className: "ds-body-sm",
    style: {
      margin: '6px 0 0',
      color: 'var(--color-steel)'
    }
  }, "or $", Math.round(total / 12), "/mo with Buy now, pay later"), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 1,
      background: 'var(--color-hairline-soft)',
      margin: '20px 0'
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "ds-body-sm-bold",
    style: {
      color: 'var(--color-ink)',
      marginBottom: 10
    }
  }, "Frame \u2014 ", frame.name), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 14,
      marginBottom: 22
    }
  }, FRAMES.map(f => /*#__PURE__*/React.createElement(ColorSwatch, {
    key: f.id,
    color: f.color,
    label: f.name,
    selected: frame.id === f.id,
    onClick: () => setFrame(f)
  }))), /*#__PURE__*/React.createElement("div", {
    className: "ds-body-sm-bold",
    style: {
      color: 'var(--color-ink)',
      marginBottom: 10
    }
  }, "Lens"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 10,
      marginBottom: 22
    }
  }, LENSES.map(l => /*#__PURE__*/React.createElement(RadioOption, {
    key: l.id,
    title: l.title,
    description: l.description,
    price: l.price,
    selected: lens === l.id,
    name: "lens",
    value: l.id,
    onChange: () => setLens(l.id)
  }))), /*#__PURE__*/React.createElement(Button, {
    variant: "buy",
    fullWidth: true,
    onClick: onAdd
  }, added ? 'Added to cart ✓' : 'Add to cart'), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    fullWidth: true,
    style: {
      marginTop: 10
    }
  }, "Add to wishlist"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 18,
      marginTop: 18,
      justifyContent: 'center'
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "ds-caption",
    style: {
      color: 'var(--color-steel)',
      display: 'flex',
      gap: 6,
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("i", {
    "data-lucide": "truck",
    style: {
      width: 14,
      height: 14
    }
  }), " Free delivery"), /*#__PURE__*/React.createElement("span", {
    className: "ds-caption",
    style: {
      color: 'var(--color-steel)',
      display: 'flex',
      gap: 6,
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("i", {
    "data-lucide": "rotate-ccw",
    style: {
      width: 14,
      height: 14
    }
  }), " 30-day returns"))));
}
function SpecsAndFaq() {
  const specs = [['Camera', '12 MP ultra-wide, 3K video'], ['Audio', 'Open-ear, custom-built speakers'], ['Battery', 'Up to 4 hrs, 36 hrs with case'], ['Water resistance', 'IPX4'], ['Connectivity', 'Bluetooth 5.3, Wi-Fi 6']];
  return /*#__PURE__*/React.createElement("section", {
    className: "kit-container",
    style: {
      marginTop: 64
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "grid-2-58"
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
    className: "ds-heading-lg",
    style: {
      margin: '0 0 20px',
      color: 'var(--color-ink-deep)'
    }
  }, "Tech specs"), /*#__PURE__*/React.createElement(Card, {
    variant: "feature",
    style: {
      padding: 0
    }
  }, specs.map((s, i) => /*#__PURE__*/React.createElement("div", {
    key: s[0],
    style: {
      display: 'flex',
      justifyContent: 'space-between',
      gap: 16,
      padding: '16px 24px',
      borderBottom: i < specs.length - 1 ? '1px solid var(--color-hairline-soft)' : 'none'
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "ds-body-sm-bold",
    style: {
      color: 'var(--color-ink)'
    }
  }, s[0]), /*#__PURE__*/React.createElement("span", {
    className: "ds-body-sm",
    style: {
      color: 'var(--color-charcoal)',
      textAlign: 'right'
    }
  }, s[1]))))), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
    className: "ds-heading-lg",
    style: {
      margin: '0 0 20px',
      color: 'var(--color-ink-deep)'
    }
  }, "Why buy from Meta"), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Card, {
    variant: "warranty"
  }, /*#__PURE__*/React.createElement("div", {
    className: "ds-subtitle-lg",
    style: {
      color: 'var(--color-ink-deep)'
    }
  }, "1-year warranty included"), /*#__PURE__*/React.createElement("p", {
    className: "ds-body-sm",
    style: {
      margin: '6px 0 0',
      color: 'var(--color-charcoal)'
    }
  }, "Hardware coverage on every pair, free.")), /*#__PURE__*/React.createElement(Card, {
    variant: "warranty"
  }, /*#__PURE__*/React.createElement("div", {
    className: "ds-subtitle-lg",
    style: {
      color: 'var(--color-ink-deep)'
    }
  }, "Buy now, pay later"), /*#__PURE__*/React.createElement("p", {
    className: "ds-body-sm",
    style: {
      margin: '6px 0 0',
      color: 'var(--color-charcoal)'
    }
  }, "Split into monthly payments at checkout."))))));
}
function PdpApp() {
  const [frame, setFrame] = useState(FRAMES[0]);
  const [lens, setLens] = useState('g15');
  const [activeImg, setActiveImg] = useState(0);
  const [cart, setCart] = useState(0);
  const [added, setAdded] = useState(false);
  const add = () => {
    setCart(c => c + 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };
  useEffect(() => {
    window.lucide && window.lucide.createIcons();
  });
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(PromoBanner, {
    tone: "dark",
    cta: "Shop now"
  }, "Get 25% off the #1 selling AI glasses \u2014 limited time"), /*#__PURE__*/React.createElement(TopNav, {
    cartCount: cart
  }), /*#__PURE__*/React.createElement("div", {
    className: "kit-container",
    style: {
      paddingTop: 20
    }
  }, /*#__PURE__*/React.createElement(Breadcrumb, {
    items: [{
      label: 'Glasses',
      href: '#'
    }, {
      label: 'Ray-Ban Meta',
      href: '#'
    }, {
      label: 'Skyler (Gen 2)'
    }]
  })), /*#__PURE__*/React.createElement("section", {
    className: "kit-container",
    style: {
      marginTop: 20
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "pdp-grid"
  }, /*#__PURE__*/React.createElement(Gallery, {
    frame: frame,
    activeImg: activeImg,
    setActiveImg: setActiveImg
  }), /*#__PURE__*/React.createElement(CheckoutRail, {
    frame: frame,
    setFrame: setFrame,
    lens: lens,
    setLens: setLens,
    onAdd: add,
    added: added
  }))), /*#__PURE__*/React.createElement(SpecsAndFaq, null), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 64
    }
  }));
}
window.__renderPdp = function () {
  ReactDOM.createRoot(document.getElementById('root')).render(/*#__PURE__*/React.createElement(PdpApp, null));
  const draw = () => window.lucide && window.lucide.createIcons();
  setTimeout(draw, 60);
  setTimeout(draw, 300);
  setTimeout(draw, 700);
};
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/commerce/Pdp.jsx", error: String((e && e.message) || e) }); }

// ui_kits/marketing/Marketing.jsx
try { (() => {
const {
  useState,
  useEffect
} = React;
const {
  Button,
  PillTab,
  IconButton,
  Badge,
  Card,
  PromoBanner
} = window.MetaDesignSystem_d06bcc;

/* ---- Shared product placeholder (stands in for real photography) ---- */
function ProductPhoto({
  sweep = 'linear-gradient(135deg,#eef3fb,#dfe9f7)',
  label,
  glyph = 'glasses',
  tall = false,
  style
}) {
  return /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'relative',
      width: '100%',
      height: tall ? 460 : 300,
      background: sweep,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
      ...style
    }
  }, /*#__PURE__*/React.createElement("i", {
    "data-lucide": glyph,
    style: {
      width: 96,
      height: 96,
      color: 'rgba(10,19,23,0.32)',
      strokeWidth: 1.25
    }
  }), label && /*#__PURE__*/React.createElement("span", {
    style: {
      position: 'absolute',
      bottom: 14,
      right: 16
    },
    className: "ds-caption"
  }, label));
}

/* ---- Top navigation ---- */
function TopNav({
  tab,
  setTab
}) {
  const tabs = ['Glasses', 'Quest', 'Apps', 'Accessories'];
  return /*#__PURE__*/React.createElement("header", {
    style: {
      position: 'sticky',
      top: 0,
      zIndex: 20,
      background: 'var(--color-canvas)',
      borderBottom: '1px solid var(--color-hairline-soft)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "kit-container",
    style: {
      display: 'flex',
      alignItems: 'center',
      gap: 24,
      height: 68
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "../../assets/meta-wordmark.svg",
    height: "26",
    alt: "Meta",
    style: {
      flexShrink: 0
    }
  }), /*#__PURE__*/React.createElement("nav", {
    style: {
      display: 'flex',
      gap: 8,
      marginLeft: 8
    }
  }, tabs.map(t => /*#__PURE__*/React.createElement(PillTab, {
    key: t,
    active: tab === t,
    onClick: () => setTab(t)
  }, t))), /*#__PURE__*/React.createElement("div", {
    style: {
      flex: 1
    }
  }), /*#__PURE__*/React.createElement("div", {
    className: "search-pill"
  }, /*#__PURE__*/React.createElement("i", {
    "data-lucide": "search",
    style: {
      width: 16,
      height: 16,
      color: 'var(--color-steel)'
    }
  }), /*#__PURE__*/React.createElement("span", null, "Search")), /*#__PURE__*/React.createElement(IconButton, {
    icon: "user",
    label: "Account"
  }), /*#__PURE__*/React.createElement(IconButton, {
    icon: "shopping-bag",
    label: "Cart"
  })));
}

/* ---- Hero ---- */
function Hero() {
  return /*#__PURE__*/React.createElement("section", {
    className: "kit-container",
    style: {
      paddingTop: 40
    }
  }, /*#__PURE__*/React.createElement(Card, {
    variant: "photo",
    style: {
      position: 'relative'
    }
  }, /*#__PURE__*/React.createElement(ProductPhoto, {
    tall: true,
    sweep: "linear-gradient(120deg,#0a1317 0%,#13202b 55%,#1d3346 100%)",
    glyph: "glasses"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      position: 'absolute',
      left: 56,
      bottom: 56,
      maxWidth: 540,
      color: 'var(--color-canvas)'
    }
  }, /*#__PURE__*/React.createElement(Badge, {
    tone: "promo",
    style: {
      marginBottom: 20
    }
  }, "Limited time"), /*#__PURE__*/React.createElement("h1", {
    className: "ds-hero-display",
    style: {
      margin: 0,
      color: 'var(--color-canvas)'
    }
  }, "Look forward"), /*#__PURE__*/React.createElement("p", {
    className: "ds-subtitle-md",
    style: {
      marginTop: 16,
      color: 'rgba(255,255,255,0.86)'
    }
  }, "Ray-Ban Meta glasses with the camera, open-ear audio and Meta AI. Get 25% off the #1 selling AI glasses."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12,
      marginTop: 28
    }
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "primary",
    style: {
      background: 'var(--color-canvas)',
      color: 'var(--color-ink-deep)'
    }
  }, "Shop now"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    style: {
      color: 'var(--color-canvas)',
      borderColor: 'var(--color-canvas)'
    }
  }, "Watch the film")))));
}

/* ---- Why-buy reassurance row ---- */
function WhyBuyRow() {
  const items = [{
    icon: 'truck',
    title: 'Free 2-day delivery',
    body: 'On every order, no minimum.'
  }, {
    icon: 'rotate-ccw',
    title: 'Free 30-day returns',
    body: 'Changed your mind? Send it back.'
  }, {
    icon: 'shield-check',
    title: 'Worry-free warranty',
    body: 'One year of hardware coverage.'
  }, {
    icon: 'credit-card',
    title: 'Buy now, pay later',
    body: 'Split it into monthly payments.'
  }];
  return /*#__PURE__*/React.createElement("section", {
    className: "kit-container",
    style: {
      marginTop: 48
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "grid-4"
  }, items.map(it => /*#__PURE__*/React.createElement(Card, {
    key: it.title,
    variant: "icon-feature"
  }, /*#__PURE__*/React.createElement("i", {
    "data-lucide": it.icon,
    style: {
      width: 28,
      height: 28,
      color: 'var(--color-ink-deep)',
      strokeWidth: 1.5
    }
  }), /*#__PURE__*/React.createElement("h3", {
    className: "ds-subtitle-lg",
    style: {
      margin: '14px 0 6px',
      color: 'var(--color-ink-deep)'
    }
  }, it.title), /*#__PURE__*/React.createElement("p", {
    className: "ds-body-sm",
    style: {
      margin: 0,
      color: 'var(--color-charcoal)'
    }
  }, it.body)))));
}

/* ---- Feature cards ---- */
function FeatureCards() {
  return /*#__PURE__*/React.createElement("section", {
    className: "kit-container",
    style: {
      marginTop: 48
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "grid-2"
  }, /*#__PURE__*/React.createElement(Card, {
    variant: "photo"
  }, /*#__PURE__*/React.createElement(ProductPhoto, {
    sweep: "linear-gradient(135deg,#ffe9ef,#ffd6e2)",
    glyph: "glasses"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 32
    }
  }, /*#__PURE__*/React.createElement("h3", {
    className: "ds-heading-sm",
    style: {
      margin: 0,
      color: 'var(--color-ink-deep)'
    }
  }, "Built for prescriptions"), /*#__PURE__*/React.createElement("p", {
    className: "ds-body-md",
    style: {
      margin: '10px 0 20px',
      color: 'var(--color-charcoal)'
    }
  }, "Add single-vision, progressive or readers \u2014 fitted to your face."), /*#__PURE__*/React.createElement(Button, {
    variant: "ghost"
  }, "Learn more"))), /*#__PURE__*/React.createElement(Card, {
    variant: "photo"
  }, /*#__PURE__*/React.createElement(ProductPhoto, {
    sweep: "linear-gradient(135deg,#e9f7ee,#d4f0e0)",
    glyph: "headphones"
  }), /*#__PURE__*/React.createElement("div", {
    style: {
      padding: 32
    }
  }, /*#__PURE__*/React.createElement("h3", {
    className: "ds-heading-sm",
    style: {
      margin: 0,
      color: 'var(--color-ink-deep)'
    }
  }, "Designed for sport"), /*#__PURE__*/React.createElement("p", {
    className: "ds-body-md",
    style: {
      margin: '10px 0 20px',
      color: 'var(--color-charcoal)'
    }
  }, "Open-ear audio that keeps you aware. Sweat and water resistant."), /*#__PURE__*/React.createElement(Button, {
    variant: "ghost"
  }, "Learn more")))));
}

/* ---- Quest promo strip ---- */
function QuestStrip() {
  return /*#__PURE__*/React.createElement("section", {
    className: "kit-container",
    style: {
      marginTop: 48
    }
  }, /*#__PURE__*/React.createElement(Card, {
    variant: "promo-strip",
    style: {
      display: 'grid',
      gridTemplateColumns: '1.1fr 1fr',
      gap: 40,
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
    className: "ds-heading-lg",
    style: {
      margin: 0,
      color: 'var(--color-canvas)'
    }
  }, "Meta Quest brings the magic of virtual reality"), /*#__PURE__*/React.createElement("p", {
    className: "ds-subtitle-md",
    style: {
      margin: '14px 0 26px',
      color: 'rgba(255,255,255,0.82)'
    }
  }, "Mixed-reality games, fitness and big-screen entertainment \u2014 all untethered."), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      gap: 12
    }
  }, /*#__PURE__*/React.createElement(Button, {
    variant: "buy"
  }, "Shop Quest 3S"), /*#__PURE__*/React.createElement(Button, {
    variant: "secondary",
    style: {
      color: 'var(--color-canvas)',
      borderColor: 'rgba(255,255,255,0.5)'
    }
  }, "Compare headsets"))), /*#__PURE__*/React.createElement(ProductPhoto, {
    sweep: "linear-gradient(135deg,#1d3346,#2a4a64)",
    glyph: "gamepad-2",
    style: {
      borderRadius: 24,
      height: 280
    }
  })));
}

/* ---- Footer ---- */
function Footer() {
  const cols = [{
    h: 'AI Glasses',
    links: ['Ray-Ban Meta', 'Oakley Meta', 'Prescriptions', 'Accessories']
  }, {
    h: 'Quest',
    links: ['Quest 3S', 'Quest 3', 'Accessories', 'Apps & games']
  }, {
    h: 'Support',
    links: ['Help center', 'Returns', 'Warranty', 'Contact us']
  }, {
    h: 'Company',
    links: ['About Meta', 'Newsroom', 'Careers', 'Sustainability']
  }];
  return /*#__PURE__*/React.createElement("footer", {
    style: {
      marginTop: 64,
      borderTop: '1px solid var(--color-hairline-soft)'
    }
  }, /*#__PURE__*/React.createElement("div", {
    className: "kit-container",
    style: {
      paddingTop: 64,
      paddingBottom: 40,
      display: 'grid',
      gridTemplateColumns: '1.4fr repeat(4,1fr)',
      gap: 32
    }
  }, /*#__PURE__*/React.createElement("img", {
    src: "../../assets/meta-mark.svg",
    height: "28",
    alt: "Meta"
  }), cols.map(c => /*#__PURE__*/React.createElement("div", {
    key: c.h
  }, /*#__PURE__*/React.createElement("div", {
    className: "ds-body-sm-bold",
    style: {
      color: 'var(--color-ink)',
      marginBottom: 14
    }
  }, c.h), /*#__PURE__*/React.createElement("div", {
    style: {
      display: 'flex',
      flexDirection: 'column',
      gap: 10
    }
  }, c.links.map(l => /*#__PURE__*/React.createElement("a", {
    key: l,
    href: "#",
    className: "ds-body-sm",
    style: {
      color: 'var(--color-steel)',
      textDecoration: 'none'
    }
  }, l)))))), /*#__PURE__*/React.createElement("div", {
    className: "kit-container",
    style: {
      borderTop: '1px solid var(--color-hairline-soft)',
      paddingTop: 24,
      paddingBottom: 40,
      display: 'flex',
      gap: 20,
      alignItems: 'center'
    }
  }, /*#__PURE__*/React.createElement("span", {
    className: "ds-caption",
    style: {
      color: 'var(--color-stone)'
    }
  }, "\xA9 Meta 2026"), /*#__PURE__*/React.createElement("span", {
    className: "ds-caption",
    style: {
      color: 'var(--color-stone)'
    }
  }, "Privacy"), /*#__PURE__*/React.createElement("span", {
    className: "ds-caption",
    style: {
      color: 'var(--color-stone)'
    }
  }, "Terms"), /*#__PURE__*/React.createElement("span", {
    className: "ds-caption",
    style: {
      color: 'var(--color-stone)'
    }
  }, "Cookies"), /*#__PURE__*/React.createElement("span", {
    className: "ds-caption",
    style: {
      color: 'var(--color-stone)'
    }
  }, "English (US)")));
}
function MarketingApp() {
  const [tab, setTab] = useState('Glasses');
  useEffect(() => {
    window.lucide && window.lucide.createIcons();
  });
  return /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(PromoBanner, {
    tone: "yellow",
    cta: "Shop now"
  }, "Get 25% off the #1 selling AI glasses \u2014 limited time"), /*#__PURE__*/React.createElement(TopNav, {
    tab: tab,
    setTab: setTab
  }), /*#__PURE__*/React.createElement(Hero, null), /*#__PURE__*/React.createElement(WhyBuyRow, null), /*#__PURE__*/React.createElement(FeatureCards, null), /*#__PURE__*/React.createElement(QuestStrip, null), /*#__PURE__*/React.createElement(Footer, null), /*#__PURE__*/React.createElement("div", {
    style: {
      height: 24
    }
  }));
}
window.__renderMarketing = function () {
  ReactDOM.createRoot(document.getElementById('root')).render(/*#__PURE__*/React.createElement(MarketingApp, null));
  const draw = () => window.lucide && window.lucide.createIcons();
  setTimeout(draw, 60);
  setTimeout(draw, 300);
};
})(); } catch (e) { __ds_ns.__errors.push({ path: "ui_kits/marketing/Marketing.jsx", error: String((e && e.message) || e) }); }

__ds_ns.Button = __ds_scope.Button;

__ds_ns.IconButton = __ds_scope.IconButton;

__ds_ns.PillTab = __ds_scope.PillTab;

__ds_ns.Badge = __ds_scope.Badge;

__ds_ns.ColorSwatch = __ds_scope.ColorSwatch;

__ds_ns.Input = __ds_scope.Input;

__ds_ns.RadioOption = __ds_scope.RadioOption;

__ds_ns.Breadcrumb = __ds_scope.Breadcrumb;

__ds_ns.PromoBanner = __ds_scope.PromoBanner;

__ds_ns.Card = __ds_scope.Card;

})();
