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
int n=(int)num(d.get("n")),all=(1<<n)-1;class DFS{long go(int cols,int left,int right){if(cols==all)return 1;int choices=all&~(cols|left|right);long count=0;while(choices!=0){int bit=choices&-choices;choices-=bit;count+=go(cols|bit,(left|bit)<<1,(right|bit)>>>1);}return count;}}return new DFS().go(0,0,0);
    }
}
