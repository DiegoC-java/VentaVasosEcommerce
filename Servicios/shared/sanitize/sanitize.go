// Package sanitize provee funciones para limpiar inputs de usuario
// y prevenir XSS e inyección antes de procesarlos en la lógica de negocio.
package sanitize

import (
	"html"
	"regexp"
	"strings"
	"unicode/utf8"
)

var (
	// Patrones de XSS comunes
	scriptTag     = regexp.MustCompile(`(?i)<\s*script[^>]*>[\s\S]*?<\s*/\s*script\s*>`)
	eventHandlers = regexp.MustCompile(`(?i)\bon\w+\s*=`)
	jsProtocol    = regexp.MustCompile(`(?i)(javascript|vbscript|data)\s*:`)
	sqlKeywords   = regexp.MustCompile(`(?i)\b(UNION\s+SELECT|DROP\s+TABLE|INSERT\s+INTO|DELETE\s+FROM|UPDATE\s+SET|EXEC\s*\(|xp_cmdshell|OR\s+1\s*=\s*1|AND\s+1\s*=\s*1)\b`)
	nullBytes     = regexp.MustCompile(`\x00`)
	// Caracteres de control ASCII (excepto tab, newline, carriage return)
	controlChars = regexp.MustCompile(`[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]`)
)

// Text sanitiza un string de texto plano: elimina null bytes, caracteres de
// control, patrones de XSS y trunca a maxLen runas (0 = sin límite).
func Text(input string, maxLen int) string {
	if !utf8.ValidString(input) {
		input = strings.ToValidUTF8(input, "")
	}
	input = nullBytes.ReplaceAllString(input, "")
	input = controlChars.ReplaceAllString(input, "")
	input = scriptTag.ReplaceAllString(input, "")
	input = eventHandlers.ReplaceAllString(input, "")
	input = jsProtocol.ReplaceAllString(input, "")
	input = strings.TrimSpace(input)

	if maxLen > 0 {
		runes := []rune(input)
		if len(runes) > maxLen {
			input = string(runes[:maxLen])
		}
	}
	return input
}

// HTML sanitiza y escapa un string para mostrarlo como texto dentro de HTML.
func HTML(input string) string {
	return html.EscapeString(Text(input, 0))
}

// Email normaliza un email: trim, lowercase y quita caracteres peligrosos.
func Email(input string) string {
	input = strings.TrimSpace(strings.ToLower(input))
	input = nullBytes.ReplaceAllString(input, "")
	// Solo permite caracteres válidos para emails
	var b strings.Builder
	for _, r := range input {
		if (r >= 'a' && r <= 'z') || (r >= '0' && r <= '9') ||
			r == '@' || r == '.' || r == '_' || r == '-' || r == '+' {
			b.WriteRune(r)
		}
	}
	return b.String()
}

// IsSQLInjection retorna true si el string contiene patrones de SQL injection.
// Usar para logging/alertas; la protección real es siempre con queries parametrizadas.
func IsSQLInjection(input string) bool {
	return sqlKeywords.MatchString(input)
}

// Phone limpia un número de teléfono: solo dígitos, +, -, espacios y paréntesis.
func Phone(input string) string {
	var b strings.Builder
	for _, r := range input {
		if (r >= '0' && r <= '9') || r == '+' || r == '-' || r == ' ' || r == '(' || r == ')' {
			b.WriteRune(r)
		}
	}
	return strings.TrimSpace(b.String())
}

// AlphaNum permite solo letras, números y espacios.
func AlphaNum(input string) string {
	var b strings.Builder
	for _, r := range input {
		if (r >= 'a' && r <= 'z') || (r >= 'A' && r <= 'Z') ||
			(r >= '0' && r <= '9') || r == ' ' {
			b.WriteRune(r)
		}
	}
	return strings.TrimSpace(b.String())
}
