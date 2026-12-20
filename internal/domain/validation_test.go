package domain_test

import (
	"errors"
	"strings"
	"testing"

	"github.com/pmurzin/ai-for-developers-project-386/internal/domain"
)

func TestValidateMeetingTypeInput(t *testing.T) {
	tests := []struct {
		name        string
		title       string
		description string
		duration    int
		wantErr     string
		wantTitle   string
		wantDesc    string
	}{
		{
			name:        "valid trims values",
			title:       "  Консультация  ",
			description: "  Разбор задачи  ",
			duration:    30,
			wantTitle:   "Консультация",
			wantDesc:    "Разбор задачи",
		},
		{
			name:        "valid boundaries",
			title:       strings.Repeat("я", 100),
			description: strings.Repeat("я", 500),
			duration:    240,
			wantTitle:   strings.Repeat("я", 100),
			wantDesc:    strings.Repeat("я", 500),
		},
		{
			name:        "empty title",
			title:       "   ",
			description: "Разбор задачи",
			duration:    30,
			wantErr:     domain.MessageTitleRequired,
		},
		{
			name:        "title too long",
			title:       strings.Repeat("я", 101),
			description: "Разбор задачи",
			duration:    30,
			wantErr:     domain.MessageTitleTooLong,
		},
		{
			name:        "empty description",
			title:       "Консультация",
			description: " \t ",
			duration:    30,
			wantErr:     domain.MessageDescriptionRequired,
		},
		{
			name:        "description too long",
			title:       "Консультация",
			description: strings.Repeat("я", 501),
			duration:    30,
			wantErr:     domain.MessageDescriptionTooLong,
		},
		{
			name:        "duration below minimum",
			title:       "Консультация",
			description: "Разбор задачи",
			duration:    14,
			wantErr:     domain.DurationValidationMessage(),
		},
		{
			name:        "duration above maximum",
			title:       "Консультация",
			description: "Разбор задачи",
			duration:    241,
			wantErr:     domain.DurationValidationMessage(),
		},
		{
			name:        "duration not multiple of step",
			title:       "Консультация",
			description: "Разбор задачи",
			duration:    20,
			wantErr:     domain.DurationValidationMessage(),
		},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			input, err := domain.ValidateMeetingTypeInput(tt.title, tt.description, tt.duration)
			if tt.wantErr != "" {
				if err == nil {
					t.Fatalf("err = nil, want %q", tt.wantErr)
				}
				if !errors.Is(err, domain.ErrValidation) {
					t.Fatalf("err = %v, want domain.ErrValidation", err)
				}
				if err.Error() != tt.wantErr {
					t.Fatalf("err = %q, want %q", err.Error(), tt.wantErr)
				}
				return
			}
			if err != nil {
				t.Fatalf("unexpected error: %v", err)
			}
			if input.Title != tt.wantTitle {
				t.Fatalf("Title = %q, want %q", input.Title, tt.wantTitle)
			}
			if input.Description != tt.wantDesc {
				t.Fatalf("Description = %q, want %q", input.Description, tt.wantDesc)
			}
			if input.DurationMinutes != tt.duration {
				t.Fatalf("DurationMinutes = %d, want %d", input.DurationMinutes, tt.duration)
			}
		})
	}
}

func TestDefaultCalendarParams(t *testing.T) {
	params := domain.DefaultCalendarParams
	if params.Timezone != "UTC" {
		t.Fatalf("Timezone = %q, want UTC", params.Timezone)
	}
	wantDays := []int{1, 2, 3, 4, 5}
	if len(params.WorkingDays) != len(wantDays) {
		t.Fatalf("WorkingDays = %v, want %v", params.WorkingDays, wantDays)
	}
	for i, day := range wantDays {
		if params.WorkingDays[i] != day {
			t.Fatalf("WorkingDays = %v, want %v", params.WorkingDays, wantDays)
		}
	}
	if params.WorkStart != "09:00" || params.WorkEnd != "17:00" {
		t.Fatalf("work hours = %s-%s, want 09:00-17:00", params.WorkStart, params.WorkEnd)
	}
	if params.SlotStepMinutes != 30 {
		t.Fatalf("SlotStepMinutes = %d, want 30", params.SlotStepMinutes)
	}
	if params.WindowDays != 14 {
		t.Fatalf("WindowDays = %d, want 14", params.WindowDays)
	}
	if params.MinDurationMinutes != 15 || params.MaxDurationMinutes != 240 || params.DurationStepMinutes != 15 {
		t.Fatalf("duration limits = %d-%d step %d, want 15-240 step 15",
			params.MinDurationMinutes, params.MaxDurationMinutes, params.DurationStepMinutes)
	}
}
