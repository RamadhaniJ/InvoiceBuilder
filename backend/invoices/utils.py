from decimal import Decimal, InvalidOperation

try:
    from num2words import num2words
except ImportError:
    num2words = None


def amount_in_words(amount, currency="TZS"):
    """500000 -> 'Five Hundred Thousand TZS Only'"""
    try:
        amount = Decimal(str(amount or 0))
    except (InvalidOperation, ValueError):
        return f"{currency} {amount}"

    whole = int(amount)
    cents = int((amount - whole) * 100)

    if num2words is None:
        return f"{currency} {whole:,}" + (f" and {cents:02d}/100" if cents else "")

    try:
        words = num2words(whole, lang="en").title()
    except Exception:
        return f"{currency} {whole:,}"

    if cents:
        try:
            cents_words = num2words(cents, lang="en").title()
        except Exception:
            cents_words = str(cents)
        return f"{words} {currency} and {cents_words} Cents Only"
    return f"{words} {currency} Only"



