package logger

import (
	"os"

	"github.com/sirupsen/logrus"
)

var Log *logrus.Logger

func init() {
	Log = logrus.New()

	// Set output
	Log.SetOutput(os.Stdout)

	// Set log level from env or default to info
	level := os.Getenv("LOG_LEVEL")
	switch level {
	case "debug":
		Log.SetLevel(logrus.DebugLevel)
	case "warn":
		Log.SetLevel(logrus.WarnLevel)
	case "error":
		Log.SetLevel(logrus.ErrorLevel)
	default:
		Log.SetLevel(logrus.InfoLevel)
	}

	// Set JSON formatter for production
	env := os.Getenv("NODE_ENV")
	if env == "production" {
		Log.SetFormatter(&logrus.JSONFormatter{
			TimestampFormat: "2006-01-02T15:04:05.000Z07:00",
		})
	} else {
		Log.SetFormatter(&logrus.TextFormatter{
			FullTimestamp:   true,
			TimestampFormat: "2006-01-02 15:04:05",
		})
	}
}

// WithFields creates a new logger entry with fields
func WithFields(fields logrus.Fields) *logrus.Entry {
	return Log.WithFields(fields)
}

// Info logs info level message
func Info(args ...interface{}) {
	Log.Info(args...)
}

// Debug logs debug level message
func Debug(args ...interface{}) {
	Log.Debug(args...)
}

// Warn logs warn level message
func Warn(args ...interface{}) {
	Log.Warn(args...)
}

// Error logs error level message
func Error(args ...interface{}) {
	Log.Error(args...)
}

// Fatal logs fatal level message and exits
func Fatal(args ...interface{}) {
	Log.Fatal(args...)
}
