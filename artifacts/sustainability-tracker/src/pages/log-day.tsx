import { useEffect, useState } from "react";
import { format, parse, isValid } from "date-fns";
import { useSearch } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { LIMITATION_TAGS, STATUS_OPTIONS } from "@/lib/constants";
import { useGetMyEntryByDate, useUpsertMyEntry, getGetMyEntryByDateQueryKey, getListMyEntriesQueryKey, getGetDashboardSummaryQueryKey } from "@workspace/api-client-react";
import { Status, LimitationTag } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";

export default function LogDay() {
  const search = useSearch();
  const [date, setDate] = useState<Date>(() => {
    const param = new URLSearchParams(search).get("date");
    if (param) {
      const parsed = parse(param, "yyyy-MM-dd", new Date());
      if (isValid(parsed)) return parsed;
    }
    return new Date();
  });
  const dateStr = format(date, "yyyy-MM-dd");
  
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: entryEnv, isLoading } = useGetMyEntryByDate(
    { date: dateStr }, 
    { query: { enabled: !!dateStr, queryKey: getGetMyEntryByDateQueryKey({ date: dateStr }) } }
  );

  const upsertEntry = useUpsertMyEntry();

  const [status, setStatus] = useState<Status | null>(null);
  const [feeling, setFeeling] = useState("");
  const [note, setNote] = useState("");
  const [tags, setTags] = useState<LimitationTag[]>([]);

  // Sync with fetched data
  useEffect(() => {
    if (entryEnv?.entry) {
      setStatus(entryEnv.entry.status as Status);
      setFeeling(entryEnv.entry.feeling || "");
      setNote(entryEnv.entry.note || "");
      setTags(entryEnv.entry.limitationTags as LimitationTag[] || []);
    } else if (!isLoading) {
      // Reset if no entry
      setStatus(null);
      setFeeling("");
      setNote("");
      setTags([]);
    }
  }, [entryEnv, isLoading, dateStr]);

  const toggleTag = (tag: LimitationTag) => {
    setTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  };

  const handleSave = () => {
    if (!status) return;

    upsertEntry.mutate({
      data: {
        date: dateStr,
        status,
        feeling: feeling || null,
        note: note || null,
        limitationTags: tags,
      }
    }, {
      onSuccess: (newEntry) => {
        toast({
          title: "Day logged successfully",
          description: "Your reflection has been saved.",
        });
        // Invalidate queries
        queryClient.invalidateQueries({ queryKey: getGetMyEntryByDateQueryKey({ date: dateStr }) });
        queryClient.invalidateQueries({ queryKey: getListMyEntriesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      },
      onError: () => {
        toast({
          title: "Error saving entry",
          description: "Please try again.",
          variant: "destructive"
        });
      }
    });
  };

  const handlePrevDay = () => setDate(d => { const nd = new Date(d); nd.setDate(nd.getDate() - 1); return nd; });
  const handleNextDay = () => setDate(d => { const nd = new Date(d); nd.setDate(nd.getDate() + 1); return nd; });

  const isToday = dateStr === format(new Date(), "yyyy-MM-dd");

  return (
    <Layout>
      <div className="space-y-8 animate-in fade-in duration-500">
        {/* Header / Date Picker */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-ink tracking-tight">How was your day?</h1>
            <div className="flex items-center gap-2 mt-1">
              <Button variant="ghost" size="icon" className="h-11 w-11 rounded-full" onClick={handlePrevDay} aria-label="Previous day">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="ghost" className="h-11 px-3 font-medium text-graphite-2 hover:text-bain-red">
                    {isToday ? "Today, " : ""}{format(date, "MMM d, yyyy")}
                    <CalendarIcon className="ml-2 h-4 w-4 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="center">
                  <Calendar
                    mode="single"
                    selected={date}
                    onSelect={(d) => d && setDate(d)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>

              <Button variant="ghost" size="icon" className="h-11 w-11 rounded-full" onClick={handleNextDay} disabled={isToday} aria-label="Next day">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>

        {isLoading ? (
          <div className="py-20 flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-slate-300" />
          </div>
        ) : (
          <div className="space-y-10">
            {/* Status Selection */}
            <div className="space-y-3">
              <label className="text-sm font-medium text-graphite-2 uppercase tracking-wider">Overall Status</label>
              <div className="grid gap-3 sm:grid-cols-3">
                {STATUS_OPTIONS.map((opt) => {
                  const isActive = status === opt.value;
                  return (
                    <button
                      key={opt.value}
                      onClick={() => setStatus(opt.value)}
                      className={`flex flex-col items-center justify-center p-5 min-h-[44px] rounded-2xl border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-bain-red focus-visible:ring-offset-2 ${isActive ? opt.activeClass : opt.colorClass}`}
                      aria-pressed={isActive}
                      data-testid={`status-${opt.value}`}
                    >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center mb-3 ${isActive ? 'bg-white/20' : opt.iconClass}`}>
                        <span className="font-bold text-lg">{opt.icon}</span>
                      </div>
                      <span className="font-semibold text-lg">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {status && (
              <div className="space-y-10 animate-in slide-in-from-top-4 fade-in duration-500">
                {/* Feelings */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-graphite-2 uppercase tracking-wider">Reflection</label>
                  <Textarea 
                    placeholder="How did you feel about your workload today?"
                    value={feeling}
                    onChange={(e) => setFeeling(e.target.value)}
                    className="min-h-[100px] resize-y rounded-2xl p-4 bg-white border-graphite-4 text-base shadow-sm focus-visible:ring-bain-red"
                  />
                </div>

                {/* Limitations */}
                {(status === "red" || status === "grey") && (
                  <div className="space-y-3 animate-in fade-in duration-300">
                    <label className="text-sm font-medium text-graphite-2 uppercase tracking-wider">What limited you? <span className="lowercase text-graphite-3 font-normal">(select all that apply)</span></label>
                    <div className="flex flex-wrap gap-2">
                      {LIMITATION_TAGS.map((tag) => {
                        const isActive = tags.includes(tag);
                        return (
                          <button
                            key={tag}
                            onClick={() => toggleTag(tag)}
                            className={`px-4 min-h-[44px] rounded-full text-sm font-medium transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-bain-red ${isActive ? 'bg-bain-red text-white shadow-sm' : 'bg-white border border-graphite-4 text-graphite-1 hover:border-graphite-3 hover:bg-graphite-5'}`}
                            aria-pressed={isActive}
                          >
                            {tag}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Optional Note */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-graphite-2 uppercase tracking-wider">Additional Notes <span className="lowercase text-graphite-3 font-normal">(optional)</span></label>
                  <Textarea 
                    placeholder="Anything else to remember?"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    className="min-h-[80px] resize-none rounded-2xl p-4 bg-white border-graphite-4 text-base shadow-sm focus-visible:ring-bain-red"
                  />
                </div>

                {/* Save action */}
                <div className="pt-4 pb-8">
                  <Button 
                    onClick={handleSave} 
                    className="w-full h-14 rounded-2xl text-lg font-medium shadow-md"
                    disabled={upsertEntry.isPending}
                  >
                    {upsertEntry.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Save Entry"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Layout>
  );
}
