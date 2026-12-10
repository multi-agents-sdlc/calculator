"""Calculator package.

Domain core of the command line calculator: arithmetic operations, expression
parsing and the console interface live in sibling modules of this package.

This ``__init__`` is intentionally kept free of imports so that importing the
package has no side effects and so that the parser/CLI modules can depend on
``calculator.operations`` without creating import cycles.
"""
