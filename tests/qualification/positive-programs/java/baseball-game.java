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
List<Long>a=new ArrayList<>();long sum=0;for(Object o:list(d.get("rounds"))){String t=str(o);if(t.equals("C"))sum-=a.remove(a.size()-1);else{long x=t.equals("D")?a.get(a.size()-1)*2:t.equals("+")?a.get(a.size()-1)+a.get(a.size()-2):Long.parseLong(t);a.add(x);sum+=x;}}return sum;
    }
}
