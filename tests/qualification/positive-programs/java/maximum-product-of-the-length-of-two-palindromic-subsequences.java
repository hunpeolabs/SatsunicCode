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
String s=str(d.get("text"));int size=1<<s.length();int[] best=new int[size];for(int mask=1;mask<size;mask++){StringBuilder b=new StringBuilder();for(int i=0;i<s.length();i++)if((mask&(1<<i))!=0)b.append(s.charAt(i));String t=b.toString();if(t.equals(b.reverse().toString()))best[mask]=t.length();for(int i=0;i<s.length();i++)if((mask&(1<<i))!=0)best[mask]=Math.max(best[mask],best[mask^(1<<i)]);}int out=0;for(int mask=0;mask<size;mask++)out=Math.max(out,best[mask]*best[(size-1)^mask]);return out;
    }
}
