import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
List<Object> words=list(d.get("words"));Set<String> dict=new HashSet<>();for(Object w:words)dict.add(str(w));List<Object> out=new ArrayList<>();for(Object raw:words){String w=str(raw);int[] parts=new int[w.length()+1];Arrays.fill(parts,-1000000);parts[0]=0;for(int end=1;end<=w.length();end++)for(int start=0;start<end;start++)if(parts[start]>=0&&dict.contains(w.substring(start,end)))parts[end]=Math.max(parts[end],parts[start]+1);if(parts[w.length()]>=2)out.add(w);}return out;
    }
}
