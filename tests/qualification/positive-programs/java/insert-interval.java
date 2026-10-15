import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
static List<long[]> intervals(Object raw){List<long[]> a=new ArrayList<>();for(Object x:list(raw))a.add(arr(x));return a;}
static List<Object> ranges(List<long[]> a){List<Object> out=new ArrayList<>();for(long[] r:a)out.add(boxed(r));return out;}

    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
List<long[]> a=intervals(d.get("intervals")),out=new ArrayList<>();long[] add=arr(d.get("newInterval"));int i=0;while(i<a.size()&&a.get(i)[1]<add[0])out.add(a.get(i++));while(i<a.size()&&a.get(i)[0]<=add[1]){add[0]=Math.min(add[0],a.get(i)[0]);add[1]=Math.max(add[1],a.get(i++)[1]);}out.add(add);while(i<a.size())out.add(a.get(i++));return ranges(out);
    }
}
