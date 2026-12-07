export class FakeElement {
  constructor(tagName) {
    this.tagName = tagName.toUpperCase();
    this.childNodes = [];
    this.attributes = new Map();
    this.dataset = {};
    this.className = '';
    this.hidden = false;
    this._textContent = '';
  }

  get textContent() {
    if (this.childNodes.length > 0) {
      return this.childNodes.map((child) => child.textContent).join('');
    }
    return this._textContent;
  }

  set textContent(value) {
    this._textContent = String(value);
    this.childNodes = [];
  }

  append(...nodes) {
    for (const node of nodes) {
      this.childNodes.push(node);
    }
  }

  replaceChildren(...nodes) {
    this.childNodes = [];
    this._textContent = '';
    this.append(...nodes);
  }

  setAttribute(name, value) {
    this.attributes.set(name, String(value));
  }

  getAttribute(name) {
    return this.attributes.has(name) ? this.attributes.get(name) : null;
  }

  removeAttribute(name) {
    this.attributes.delete(name);
  }

  querySelectorAll(tagName) {
    const wanted = String(tagName).toUpperCase();
    const found = [];
    const walk = (node) => {
      for (const child of node.childNodes) {
        if (child.tagName === wanted) {
          found.push(child);
        }
        walk(child);
      }
    };
    walk(this);
    return found;
  }

  find(predicate) {
    for (const child of this.childNodes) {
      if (predicate(child)) {
        return child;
      }
      const nested = child.find?.(predicate);
      if (nested) {
        return nested;
      }
    }
    return null;
  }
}

export function createDocument() {
  return {
    createElement(tagName) {
      return new FakeElement(tagName);
    },
  };
}
