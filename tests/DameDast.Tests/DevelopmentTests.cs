using System.Text.Json;
using DameDast.Domain;
using Xunit;

namespace DameDast.Tests;
public sealed class DevelopmentTests
{
    private static Mutation Change(string kind, object data, Guid? id = null, long version = 0) => new(Guid.NewGuid(), id ?? Guid.NewGuid(), kind, version, false, JsonSerializer.SerializeToElement(data, FinanceRules.Json));
    [Fact]
    public void CustomLearningSectionsPersistAndActivitiesRequireTheirSection()
    {
        var section = FinanceRules.Apply([], Change("learningSection", new LearningSection("Research")));
        var activity = new DevelopmentEntry(new(2026, 12, 3), "custom:" + section.Id, "Read", 20, "", false);
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([], Change("developmentEntry", activity)));
        var saved = FinanceRules.Apply([section], Change("developmentEntry", activity));
        Assert.Equal(activity.Area, FinanceRules.Read<DevelopmentEntry>(saved.Data).Area);
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([section], Change("learningSection", new LearningSection("Research"))));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([], Change("learningSection", new LearningSection(" "))));
    }

    [Fact]
    public void ProjectTotalsAndUserCountAreIndependentAndBounded()
    {
        var project = new Project("App", "Description", 1000, 300, 42);
        var saved = FinanceRules.Apply([], Change("project", project));
        Assert.Equal(project, FinanceRules.Read<Project>(saved.Data));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([], Change("project", project with { Income = -1 })));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([], Change("project", project with { Expense = 0.1m })));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([], Change("project", project with { UserCount = -1 })));
    }

    [Fact]
    public void ActivitiesAndWorkoutNotesPersistWithVersionProtection()
    {
        var data = new DevelopmentEntry(new(2026,11,28), "study", "System design", 45, "Chapter one", false);
        var saved = FinanceRules.Apply([], Change("developmentEntry", data));
        Assert.Equal(data, FinanceRules.Read<DevelopmentEntry>(saved.Data));
        var done = FinanceRules.Apply([saved], Change(saved.Kind, data with { Done = true }, saved.Id, saved.Version));
        Assert.True(FinanceRules.Read<DevelopmentEntry>(done.Data).Done);
        Assert.Throws<ConflictException>(() => FinanceRules.Apply([done], Change(saved.Kind, data, saved.Id, saved.Version)));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([], Change("developmentEntry", data with { Minutes = 1441 })));
        var program = new WorkoutProgram("Day A", "## Chest\n- Bench press 3×10");
        Assert.Equal(program, FinanceRules.Read<WorkoutProgram>(FinanceRules.Apply([], Change("workoutProgram", program)).Data));
    }
    [Fact]
    public void LessonPlansRequireTheImportedLessonAndWeightsAreUniquePerDay()
    {
        var lesson = FinanceRules.Apply([], Change("languageLesson", new LanguageLesson("Grammar", "# Grammar", "grammar.md")));
        var plan = new DevelopmentEntry(new(2026,11,28), "lesson", "Grammar", 20, "", false, lesson.Id);
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([], Change("developmentEntry", plan)));
        Assert.Equal(lesson.Id, FinanceRules.Read<DevelopmentEntry>(FinanceRules.Apply([lesson], Change("developmentEntry", plan)).Data).ResourceId);
        var weight = new WeightMeasurement(new(2026,11,26),68.5m);
        var saved = FinanceRules.Apply([], Change("weightEntry", weight));
        Assert.Equal(68.5m, FinanceRules.Read<WeightMeasurement>(saved.Data).Kg);
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([saved], Change("weightEntry", weight)));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([], Change("weightEntry", weight with { Kg=68.55m })));
        var goal=FinanceRules.Apply([], Change("weightGoal", weight with { Kg=72m }));
        Assert.Throws<FinanceException>(() => FinanceRules.Apply([goal], Change("weightGoal", weight)));
    }
}
