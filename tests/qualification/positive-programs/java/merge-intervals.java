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
List<long[]> a=intervals(d.get("intervals")),out=new ArrayList<>();a.sort((x,y)->x[0]==y[0]?Long.compare(x[1],y[1]):Long.compare(x[0],y[0]));for(long[] r:a){if(!out.isEmpty()&&r[0]<=out.get(out.size()-1)[1])out.get(out.size()-1)[1]=Math.max(out.get(out.size()-1)[1],r[1]);else out.add(r);}return ranges(out);
    }
}
